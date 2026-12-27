using CircuitBay.Domain.Common;

namespace CircuitBay.Domain.Entities;

public class Coupon : BaseEntity
{
    public string Code { get; set; } = string.Empty;
    public bool IsPercentage { get; set; }
    public decimal Value { get; set; }
    public decimal? MinOrderJod { get; set; }
    public decimal? MaxDiscountJod { get; set; }
    public int? MaxUsageCount { get; set; }
    public int UsedCount { get; set; }
    public DateTime? ExpiresAt { get; set; }
    public bool IsActive { get; set; } = true;
}
