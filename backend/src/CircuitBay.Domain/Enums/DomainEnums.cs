namespace CircuitBay.Domain.Enums;

public enum ProductCondition { New, OpenBox, CertifiedRefurb }

public enum InventoryTransactionType
{
    Sale, Return, Transfer, Adjustment, Damage, PurchaseOrder
}

public enum DeliveryZone
{
    AmmanStandard,
    GovernoratesStandard,
    AmmanExpressSameDay,
    InStorePickup
}

public enum PaymentMethod
{
    CashOnDelivery,
    Card,
    ZainCash,
    ArabiMobiCash,
    InstallmentInquiry
}

public enum PaymentStatus { Pending, Paid, Failed, Refunded }

public enum OrderStatus
{
    Pending, Confirmed, Packed, Shipped, Delivered, Cancelled, Refunded
}

public enum UserRole
{
    Guest, Customer, B2BBuyer, SalesStaff, WarehouseStaff, Admin
}

public enum InquiryType
{
    WhatsAppChat, GetOffer, BackInStock, PriceDrop, B2BQuote, FinancingApply
}

public enum RmaStatus
{
    Submitted, Approved, Rejected, InRepair, Shipped, Completed
}
