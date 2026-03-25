import type { Principal } from "@icp-sdk/core/principal";
export interface Some<T> {
    __kind__: "Some";
    value: T;
}
export interface None {
    __kind__: "None";
}
export type Option<T> = Some<T> | None;
export interface Client {
    period: string;
    name: string;
    gstin: string;
}
export interface InvoiceRow {
    ip: string;
    irn: string;
    pos: string;
    client: Client;
    invoice_number: string;
    cess: bigint;
    cgst: bigint;
    igst: bigint;
    sgst: bigint;
    taxable_val: bigint;
    invoice_date: string;
    total_tax: bigint;
    invoice_val: bigint;
    doc_type: string;
    tax_val: bigint;
}
export interface backendInterface {
    addClient(name: string, gstin: string, period: string): Promise<void>;
    addInvoice(row: InvoiceRow): Promise<void>;
    deleteClient(name: string): Promise<void>;
    getAllClients(): Promise<Array<Client>>;
    getAllInvoices(): Promise<Array<InvoiceRow>>;
    getClient(name: string): Promise<Client>;
    getInvoice(invoice_number: string): Promise<InvoiceRow>;
    loadJson(): Promise<string>;
    saveJson(_json: string): Promise<void>;
}
