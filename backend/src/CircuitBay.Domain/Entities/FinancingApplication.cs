using CircuitBay.Domain.Common;

namespace CircuitBay.Domain.Entities;

public enum FinancingStatus { Submitted, UnderReview, Approved, Rejected }

public class FinancingApplication : BaseEntity
{
    public string? UserId { get; set; }
    public string FullName { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public string Phone { get; set; } = string.Empty;
    public string NationalId { get; set; } = string.Empty;
    public decimal MonthlyIncomeJod { get; set; }
    public string EmployerName { get; set; } = string.Empty;
    public int? ProductId { get; set; }
    public Product? Product { get; set; }
    public decimal RequestedAmountJod { get; set; }
    public int TermMonths { get; set; }
    public FinancingStatus Status { get; set; } = FinancingStatus.Submitted;
    public string? StaffNotes { get; set; }
}
