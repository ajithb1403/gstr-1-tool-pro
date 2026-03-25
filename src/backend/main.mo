import Map "mo:core/Map";
import Text "mo:core/Text";
import Runtime "mo:core/Runtime";
import Iter "mo:core/Iter";
import Order "mo:core/Order";
import Nat "mo:core/Nat";

actor {
  type Client = {
    name : Text;
    gstin : Text;
    period : Text;
  };

  module Client {
    type Self = Client;
    public func compare(client1 : Self, client2 : Self) : Order.Order {
      switch (Text.compare(client1.name, client2.name)) {
        case (#equal) {
          switch (Text.compare(client1.gstin, client2.gstin)) {
            case (#equal) { Text.compare(client1.period, client2.period) };
            case (order) { order };
          };
        };
        case (order) { order };
      };
    };
  };

  type InvoiceRow = {
    client : Client;
    invoice_number : Text;
    invoice_date : Text;
    pos : Text;
    tax_val : Nat;
    cess : Nat;
    taxable_val : Nat;
    igst : Nat;
    cgst : Nat;
    sgst : Nat;
    total_tax : Nat;
    invoice_val : Nat;
    irn : Text;
    doc_type : Text;
    ip : Text;
  };

  type DataDump = {
    clients : [Client];
    invoices : [InvoiceRow];
  };

  let clients = Map.empty<Text, Client>();
  let invoices = Map.empty<Text, InvoiceRow>();

  public shared ({ caller }) func addClient(name : Text, gstin : Text, period : Text) : async () {
    let client : Client = { name; gstin; period };
    clients.add(name, client);
  };

  public shared ({ caller }) func addInvoice(row : InvoiceRow) : async () {
    invoices.add(row.invoice_number, row);
  };

  public query ({ caller }) func getClient(name : Text) : async Client {
    switch (clients.get(name)) {
      case (null) { Runtime.trap("Client not found") };
      case (?client) { client };
    };
  };

  public query ({ caller }) func getInvoice(invoice_number : Text) : async InvoiceRow {
    switch (invoices.get(invoice_number)) {
      case (null) { Runtime.trap("Invoice not found") };
      case (?invoice) { invoice };
    };
  };

  public query ({ caller }) func getAllClients() : async [Client] {
    clients.values().toArray().sort();
  };

  public query ({ caller }) func getAllInvoices() : async [InvoiceRow] {
    invoices.values().toArray();
  };

  public shared ({ caller }) func saveJson(_json : Text) : async () {
    Runtime.trap("Not implemented");
  };

  public query ({ caller }) func loadJson() : async Text {
    Runtime.trap("Not implemented");
  };

  public shared ({ caller }) func deleteClient(name : Text) : async () {
    if (not clients.containsKey(name)) { Runtime.trap("Client does not exist.") };
    clients.remove(name);
  };
};
