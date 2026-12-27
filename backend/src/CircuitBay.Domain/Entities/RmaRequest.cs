using CircuitBay.Domain.Common;
using CircuitBay.Domain.Enums;

namespace CircuitBay.Domain.Entities;

public class RmaRequest : BaseEntity
{
    public string UserId { get; set; } = string.Empty;
    public int DeviceId { get; set; }
    public CustomerDevice Device { get; set; } = null!;
    public string RmaNumber { get; set; } = string.Empty;
    public string Reason { get; set; } = string.Empty;
    public string? Description { get; set; }
    public RmaStatus Status { get; set; } = RmaStatus.Submitted;
    public string? StaffNotes { get; set; }
    public string? TrackingNumber { get; set; }
    public DateTime? ResolvedAt { get; set; }
}
