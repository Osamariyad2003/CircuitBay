using CircuitBay.Domain.Common;

namespace CircuitBay.Domain.Entities;

public enum QuoteStatus { Pending, Quoted, Accepted, Rejected, Expired }

public class B2BQuote : BaseEntity
{
    public string UserId { get; set; } = string.Empty;
    public string CompanyName { get; set; } = string.Empty;
    public string ContactName { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public string Phone { get; set; } = string.Empty;
    public string? TaxId { get; set; }
    public string Requirements { get; set; } = string.Empty;
    public QuoteStatus Status { get; set; } = QuoteStatus.Pending;
    public decimal? QuotedTotalJod { get; set; }
    public string? StaffNotes { get; set; }
    public DateTime? ExpiresAt { get; set; }
    public ICollection<B2BQuoteItem> Items { get; set; } = new List<B2BQuoteItem>();
}

public class B2BQuoteItem : BaseEntity
{
    public int QuoteId { get; set; }
    public B2BQuote Quote { get; set; } = null!;
    public int ProductId { get; set; }
    public Product Product { get; set; } = null!;
    public int? VariantId { get; set; }
    public int Quantity { get; set; }
    public decimal? UnitPriceJod { get; set; }
    public string? Notes { get; set; }
}
