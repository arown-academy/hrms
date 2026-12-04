// This config holds the fields that should be shown in the request summary action sheet
// TODO: This should be config-driven somehow

export const LEAVE_FIELDS = [
	{
		fieldname: "name",
		label: "ID",
		fieldtype: "Data",
	},
	{
		fieldname: "leave_type",
		label: "Leave Type",
		fieldtype: "Link",
	},
	{
		fieldname: "leave_dates",
		label: "Leave Dates",
		fieldtype: "Data",
	},
	{
		fieldname: "half_day",
		label: "Half Day",
		fieldtype: "Check",
	},
	{
		fieldname: "half_day_date",
		label: "Half Day Date",
		fieldtype: "Date",
	},
	{
		fieldname: "total_leave_days",
		label: "Total Leave Days",
		fieldtype: "Float",
	},
	{
		fieldname: "employee",
		label: "Employee",
		fieldtype: "Link",
	},
	{
		fieldname: "leave_balance",
		label: "Leave Balance",
		fieldtype: "Float",
	},
	{
		fieldname: "status",
		label: "Status",
		fieldtype: "Select",
	},
	{
		fieldname: "description",
		label: "Reason",
		fieldtype: "Small Text",
	},
]

export const EXPENSE_CLAIM_FIELDS = [
	{
		fieldname: "name",
		label: "ID",
		fieldtype: "Data",
	},
	{
		fieldname: "posting_date",
		label: "Posting Date",
		fieldtype: "Date",
	},
	{
		fieldname: "employee",
		label: "Employee",
		fieldtype: "Link",
	},
	{
		fieldname: "expenses",
		label: "Expenses",
		fieldtype: "Table",
		componentName: "ExpenseItems",
	},
	{
		fieldname: "total_claimed_amount",
		label: "Total Claimed Amount",
		fieldtype: "Currency",
	},
	{
		fieldname: "total_sanctioned_amount",
		label: "Total Sanctioned Amount",
		fieldtype: "Currency",
	},
	{
		fieldname: "total_taxes_and_charges",
		label: "Total Taxes and Charges",
		fieldtype: "Currency",
	},
	{
		fieldname: "total_advance_amount",
		label: "Total Advance Amount",
		fieldtype: "Currency",
	},
	{
		fieldname: "grand_total",
		label: "Grand Total",
		fieldtype: "Currency",
	},
	{
		fieldname: "status",
		label: "Status",
		fieldtype: "Select",
	},
	{
		fieldname: "approval_status",
		label: "Approval Status",
		fieldtype: "Select",
	},
]

// Expense Request (arown) = step 1 of an expense
export const EXPENSE_REQUEST_FIELDS = [
	{ fieldname: "name", label: "ID", fieldtype: "Data" },
	{ fieldname: "employee_name", label: "Employee", fieldtype: "Data" },
	{ fieldname: "request_date", label: "Request Date", fieldtype: "Date" },
	{ fieldname: "expense_category", label: "Expense Category", fieldtype: "Data" },
	{ fieldname: "estimated_amount", label: "Estimated Amount", fieldtype: "Currency" },
	{ fieldname: "expected_expense_date", label: "Expected Expense Approval Date", fieldtype: "Date" },
	{ fieldname: "purpose", label: "Purpose", fieldtype: "Small Text" },
	{ fieldname: "description", label: "More Details", fieldtype: "Small Text" },
	{ fieldname: "from_place", label: "From Place", fieldtype: "Data" },
	{ fieldname: "to_place", label: "To Place", fieldtype: "Data" },
	{ fieldname: "travel_start_date", label: "Travel Start Date", fieldtype: "Date" },
	{ fieldname: "travel_end_date", label: "Travel End Date", fieldtype: "Date" },
	{ fieldname: "mode_of_travel", label: "Mode of Travel", fieldtype: "Data" },
	{ fieldname: "booking_required", label: "Booking by HR Required", fieldtype: "Check" },
	{ fieldname: "booking_details", label: "What to Book", fieldtype: "Small Text" },
	{ fieldname: "workflow_state", label: "Status", fieldtype: "Data" },
]

// Employee Resignation (arown): Reporting Manager -> HR approve
export const EMPLOYEE_RESIGNATION_FIELDS = [
	{ fieldname: "name", label: "ID", fieldtype: "Data" },
	{ fieldname: "employee_name", label: "Employee", fieldtype: "Data" },
	{ fieldname: "department", label: "Department", fieldtype: "Data" },
	{ fieldname: "designation", label: "Designation", fieldtype: "Data" },
	{ fieldname: "resignation_date", label: "Resignation Date", fieldtype: "Date" },
	{ fieldname: "notice_period_days", label: "Notice Period (Days)", fieldtype: "Int" },
	{ fieldname: "expected_relieving_date", label: "Requested Last Working Day", fieldtype: "Date" },
	{ fieldname: "relieving_date", label: "Approved Relieving Date", fieldtype: "Date" },
	{ fieldname: "reason", label: "Reason for Leaving", fieldtype: "Data" },
	{ fieldname: "resignation_letter", label: "Resignation Letter / Details", fieldtype: "Small Text" },
	{ fieldname: "remarks", label: "Approver Remarks", fieldtype: "Small Text" },
	{ fieldname: "workflow_state", label: "Status", fieldtype: "Data" },
]

export const ATTENDANCE_REQUEST_FIELDS = [
	{
		fieldname: "name",
		label: "ID",
		fieldtype: "Data",
	},
	{
		fieldname: "attendance_dates",
		label: "Attendance Dates",
		fieldtype: "Data",
	},
	{
		fieldname: "total_attendance_days",
		label: "Total Attendance Days",
		fieldtype: "Data",
	},
	{
		fieldname: "include_holidays",
		label: "Include Holidays",
		fieldtype: "Check",
	},
	{
		fieldname: "shift",
		label: "Shift",
		fieldtype: "Link",
	},
	{
		fieldname: "reason",
		label: "Reason",
		fieldtype: "Select",
	},
	{
		fieldname: "employee",
		label: "Employee",
		fieldtype: "Link",
	},
]

export const SHIFT_FIELDS = [
	{
		fieldname: "name",
		label: "ID",
		fieldtype: "Data",
	},
	{
		fieldname: "shift_type",
		label: "Shift Type",
		fieldtype: "Link",
	},
	{
		fieldname: "shift_timing",
		label: "Shift Timing",
		fieldtype: "Data",
	},
	{
		fieldname: "shift_dates",
		label: "Shift Dates",
		fieldtype: "Data",
	},
	{
		fieldname: "total_shift_days",
		label: "Total Shift Days",
		fieldtype: "Data",
	},
	{
		fieldname: "employee",
		label: "Employee",
		fieldtype: "Link",
	},
]

export const SHIFT_REQUEST_FIELDS = [
	{
		fieldname: "name",
		label: "ID",
		fieldtype: "Data",
	},
	{
		fieldname: "shift_type",
		label: "Shift Type",
		fieldtype: "Link",
	},
	{
		fieldname: "shift_dates",
		label: "Shift Dates",
		fieldtype: "Data",
	},
	{
		fieldname: "total_shift_days",
		label: "Total Shift Days",
		fieldtype: "Data",
	},
	{
		fieldname: "employee",
		label: "Employee",
		fieldtype: "Link",
	},
	{
		fieldname: "status",
		label: "Status",
		fieldtype: "Select",
	},
]

export const EMPLOYEE_CHECKIN_FIELDS = [
	{
		fieldname: "name",
		label: "ID",
		fieldtype: "Data",
	},
	{
		fieldname: "log_type",
		label: "Log Type",
		fieldtype: "Data",
	},
	{
		fieldname: "date",
		label: "Date",
		fieldtype: "Date",
	},
	{
		fieldname: "formatted_time",
		label: "Time",
		fieldtype: "Time",
	},
	{
		fieldname: "formatted_latitude",
		label: "Latitude",
		fieldtype: "Data",
	},
	{
		fieldname: "formatted_longitude",
		label: "Longitude",
		fieldtype: "Data",
	},
	{
		fieldname: "geolocation",
		label: "Geolocation",
		fieldtype: "geolocation",
	},
]

export const COMPENSATORY_LEAVE_REQUEST_FIELDS = [
	{ fieldname: "name", label: "ID", fieldtype: "Data" },
	{ fieldname: "employee_name", label: "Employee", fieldtype: "Data" },
	{ fieldname: "leave_type", label: "Leave Type", fieldtype: "Link" },
	{ fieldname: "custom_comp_off_for", label: "Comp Off For", fieldtype: "Data" },
	{ fieldname: "work_dates", label: "Worked On", fieldtype: "Data" },
	{ fieldname: "custom_extra_hours", label: "Extra Hours Worked", fieldtype: "Float" },
	{ fieldname: "comp_off_days", label: "Comp Off Days", fieldtype: "Float" },
	{ fieldname: "half_day", label: "Half Day", fieldtype: "Check" },
	{ fieldname: "half_day_date", label: "Half Day Date", fieldtype: "Date" },
	{ fieldname: "workflow_state", label: "Status", fieldtype: "Data" },
	{ fieldname: "custom_leave_approver", label: "Approver L1", fieldtype: "Link" },
	{ fieldname: "custom_leave_approver_l2", label: "Approver L2", fieldtype: "Link" },
	{ fieldname: "custom_leave_approver_l3", label: "Approver L3", fieldtype: "Link" },
	{ fieldname: "custom_leave_approver_l4", label: "Approver L4", fieldtype: "Link" },
	{ fieldname: "leave_allocation", label: "Leave Allocation", fieldtype: "Link" },
	{ fieldname: "reason", label: "Reason", fieldtype: "Small Text" },
	{ fieldname: "custom_remarks", label: "Approver Remarks", fieldtype: "Small Text" },
]
