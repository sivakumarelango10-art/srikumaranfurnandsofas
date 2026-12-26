/**
 * Controlled enquiry submission & admin enquiry management service.
 * Anonymous callers may submit ONLY via validated server endpoint;
 * private enquiry rows are NEVER exposed to non-admin callers.
 */

import type {
  AdminEnquiryDto,
  CreateEnquiryResponse,
  PaginatedResponse,
} from '../types/api.ts';
import type { EnquiryRow } from '../types/database.ts';
import type { BackendRepository, EnquiryListFilter } from '../repositories/contracts.ts';
import { notFoundError, validationError } from '../utils/errors.ts';
import {
  ENQUIRY_STATUSES,
  isPlainObject,
  isUuid,
  validateCreateEnquiryBody,
} from '../utils/validation.ts';
import {
  buildCanonicalProductUrl,
  buildWhatsAppEnquiry,
  sanitizeMultiLine,
  sanitizeSingleLine,
} from '../utils/whatsapp.ts';

function toAdminEnquiryDto(r: EnquiryRow): AdminEnquiryDto {
  return {
    id: r.id,
    productId: r.product_id,
    materialId: r.material_id,
    materialColorId: r.material_color_id,
    referenceCode: r.reference_code,
    categoryName: r.category_name,
    modelName: r.model_name,
    materialName: r.material_name,
    colorName: r.color_name,
    configurationSummary: r.configuration_summary,
    productUrl: r.product_url,
    customerName: r.customer_name,
    customerPhone: r.customer_phone,
    customerMessage: r.customer_message,
    enquiryChannel: r.enquiry_channel,
    enquiryStatus: r.enquiry_status,
    whatsappUrlGenerated: r.whatsapp_url_generated,
    sourcePath: r.source_path,
    adminNotes: r.admin_notes,
    assignedTo: r.assigned_to,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  };
}

export interface EnquiryServiceConfig {
  publicSiteUrl: string;
  envWhatsAppBusinessNumber: string | null;
}

export function createEnquiryService(repo: BackendRepository, config: EnquiryServiceConfig) {
  return {
    async submitEnquiry(rawBody: unknown): Promise<CreateEnquiryResponse> {
      const input = validateCreateEnquiryBody(rawBody);

      // Enrich references safely from DB if IDs are provided
      let categoryName = input.categoryName ?? null;
      let modelName = input.modelName ?? null;
      let referenceCode = input.referenceCode ?? null;
      let materialName = input.materialName ?? null;
      let colorName = input.colorName ?? null;

      if (input.productId) {
        const prod = await repo.getProductById(input.productId);
        if (prod && prod.status === 'published') {
          modelName = prod.name;
          referenceCode = prod.reference_code;
          const cat = await repo.getCategoryById(prod.category_id);
          if (cat) categoryName = cat.name;
        }
      }

      if (input.materialId) {
        const mat = await repo.getMaterialById(input.materialId);
        if (mat && mat.status === 'published') {
          materialName = mat.name;
        }
      }

      if (input.materialColorId) {
        const color = await repo.getMaterialColorById(input.materialColorId);
        if (color && color.status === 'published') {
          if (input.materialId && color.material_id !== input.materialId) {
            throw validationError('Selected colour does not belong to the selected material');
          }
          colorName = color.name;
        }
      }

      const settingRow = await repo.getSiteSetting('contact.whatsapp_number');
      const dbPhone = typeof settingRow?.value === 'string' ? settingRow.value : null;
      const businessNumber = config.envWhatsAppBusinessNumber ?? dbPhone;

      const canonicalProductUrl = buildCanonicalProductUrl(config.publicSiteUrl, input.productPath);
      const { whatsappUrl, previewMessage } = buildWhatsAppEnquiry(businessNumber, {
        categoryName,
        modelName,
        referenceCode,
        materialName,
        colorName,
        configurationSummary: input.configurationSummary,
        canonicalProductUrl,
        customerMessage: input.customerMessage,
      });

      const saved = await repo.createEnquiry({
        product_id: input.productId ?? null,
        material_id: input.materialId ?? null,
        material_color_id: input.materialColorId ?? null,
        reference_code: sanitizeSingleLine(referenceCode, 64),
        category_name: sanitizeSingleLine(categoryName, 120),
        model_name: sanitizeSingleLine(modelName, 160),
        material_name: sanitizeSingleLine(materialName, 120),
        color_name: sanitizeSingleLine(colorName, 120),
        configuration_summary: sanitizeSingleLine(input.configurationSummary, 400),
        product_url: canonicalProductUrl,
        customer_name: sanitizeSingleLine(input.customerName, 160),
        customer_phone: sanitizeSingleLine(input.customerPhone, 32),
        customer_message: sanitizeMultiLine(input.customerMessage, 1000),
        enquiry_channel: input.enquiryChannel ?? 'whatsapp',
        enquiry_status: 'new',
        whatsapp_url_generated: whatsappUrl !== null,
        source_path: sanitizeSingleLine(input.sourcePath, 300),
        admin_notes: null,
        assigned_to: null,
      });

      return {
        enquiryId: saved.id,
        whatsappUrl,
        previewMessage,
        canonicalProductUrl,
        status: saved.enquiry_status,
      };
    },

    async listAdminEnquiries(filter: EnquiryListFilter): Promise<PaginatedResponse<AdminEnquiryDto>> {
      const { rows, total } = await repo.listEnquiries(filter);
      return {
        data: rows.map(toAdminEnquiryDto),
        meta: {
          page: filter.page,
          pageSize: filter.pageSize,
          total,
          totalPages: Math.max(1, Math.ceil(total / filter.pageSize)),
        },
      };
    },

    async updateAdminEnquiry(id: string, rawBody: unknown): Promise<AdminEnquiryDto> {
      if (!isUuid(id)) throw validationError('Invalid enquiry ID');
      if (!isPlainObject(rawBody)) throw validationError('Request body must be a JSON object');

      const patch: Partial<Pick<EnquiryRow, 'enquiry_status' | 'admin_notes' | 'assigned_to'>> = {};
      if (rawBody.enquiryStatus !== undefined) {
        if (
          typeof rawBody.enquiryStatus !== 'string' ||
          !ENQUIRY_STATUSES.includes(rawBody.enquiryStatus as EnquiryRow['enquiry_status'])
        ) {
          throw validationError('Invalid enquiryStatus', {
            enquiryStatus: [`Allowed: ${ENQUIRY_STATUSES.join(', ')}`],
          });
        }
        patch.enquiry_status = rawBody.enquiryStatus as EnquiryRow['enquiry_status'];
      }
      if (rawBody.adminNotes !== undefined) {
        patch.admin_notes =
          typeof rawBody.adminNotes === 'string'
            ? sanitizeMultiLine(rawBody.adminNotes, 2000)
            : null;
      }
      if (rawBody.assignedTo !== undefined) {
        if (rawBody.assignedTo === null) {
          patch.assigned_to = null;
        } else if (typeof rawBody.assignedTo === 'string' && isUuid(rawBody.assignedTo)) {
          patch.assigned_to = rawBody.assignedTo;
        } else {
          throw validationError('assignedTo must be a valid UUID or null');
        }
      }

      const updated = await repo.updateEnquiry(id, patch);
      if (!updated) throw notFoundError('Enquiry not found');
      return toAdminEnquiryDto(updated);
    },
  };
}
