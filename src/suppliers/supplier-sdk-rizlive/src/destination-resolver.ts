// packages/supplier-sdk-rizlive/src/destination-resolver.ts


export interface SupplierDestinationResolver {
  resolve(canonicalDestination: {
    city?: string;
    destinationId?: string;
    supplierCode: string;
  }): Promise<{
    supplierDestinationId: string;
    countryCode: string;
    type: string;
  } | null>;
}
