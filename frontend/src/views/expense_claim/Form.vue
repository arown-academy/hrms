<template>
	<ion-page>
		<ion-content :fullscreen="true">
			<FormView
				v-if="formFields.data"
				doctype="Expense Claim"
				v-model="expenseClaim"
				:isSubmittable="true"
				:fields="formFields.data"
				:id="props.id"
				:tabbedView="true"
				:tabs="tabs"
				:showAttachmentView="true"
				@validateForm="validateForm"
				:showDownloadPDFButton="true"
				@formReloaded="onFormReloaded"
			>
				<!-- Child Tables -->
				<template #expenses="{ isFormReadOnly }">
					<ExpensesTable
						v-model:expenseClaim="expenseClaim"
						:isReadOnly="isReadOnly || isFormReadOnly"
						@addExpenseItem="addExpenseItem"
						@updateExpenseItem="updateExpenseItem"
						@deleteExpenseItem="deleteExpenseItem"
					/>
				</template>

				<template #taxes="{ isFormReadOnly }">
					<ExpenseTaxesTable
						v-model:expenseClaim="expenseClaim"
						:isReadOnly="isReadOnly || isFormReadOnly"
						@addExpenseTax="addExpenseTax"
						@updateExpenseTax="updateExpenseTax"
						@deleteExpenseTax="deleteExpenseTax"
					/>
				</template>

				<template #advances="{ isFormReadOnly }">
					<ExpenseAdvancesTable
						v-model:expenseClaim="expenseClaim"
						:isReadOnly="isReadOnly || isFormReadOnly"
					/>
				</template>
			</FormView>
		</ion-content>
	</ion-page>
</template>

<script setup>
import { IonPage, IonContent } from "@ionic/vue"
import { createResource } from "frappe-ui"
import { computed, ref, watch, inject } from "vue"
import { useRoute } from "vue-router"

import FormView from "@/components/FormView.vue"
import ExpensesTable from "@/components/ExpensesTable.vue"
import ExpenseTaxesTable from "@/components/ExpenseTaxesTable.vue"
import ExpenseAdvancesTable from "@/components/ExpenseAdvancesTable.vue"
import { getCompanyCurrency } from "@/data/currencies"
import { useCurrencyConversion } from "@/composables/useCurrencyConversion"


const dayjs = inject("$dayjs")
const route = useRoute()
const REQUEST_API = "arown.arown.doctype.expense_request.expense_request"

const today = dayjs().format("YYYY-MM-DD")
const isReadOnly = ref(false)

const sessionEmployee = inject("$employee")
const currEmployee = ref(sessionEmployee.data.name)
const employeeCompany = ref(sessionEmployee.data.company)


const props = defineProps({
	id: {
		type: String,
		required: false,
	},
})

const tabs = [
	{ name: "Expenses", lastField: "taxes" },
	{ name: "Advances", lastField: "advances" },
	{ name: "Totals", lastField: "cost_center" },
]

// object to store form data
const expenseClaim = ref({
	employee: currEmployee,
	company: employeeCompany,
	doctype: "Expense Claim",
})

const companyCurrency = computed(() => getCompanyCurrency(expenseClaim.value.company))

// shown only for the Travel category (the mobile form does not evaluate depends_on)
const travelFields = [
	"custom_travel_details_section",
	"custom_purpose_of_travel",
	"custom_from_place",
	"custom_to_place",
	"custom_travel_start_date",
	"custom_travel_end_date",
	"custom_mode_of_travel",
	"custom_distance_km",
]

// get form fields
const formFields = createResource({
	url: "hrms.api.get_doctype_fields",
	params: { doctype: "Expense Claim" },
	transform(data) {
		let fields = getFilteredFields(data)

		return fields.map((field) => {
			if (field.fieldname === "posting_date") field.default = today
			// step 2 of an expense: every claim is made from an approved Expense Request
			if (field.fieldname === "custom_expense_request") field.reqd = 1
			return applyFilters(field)
		})
	},
	onSuccess(_data) {
		setFieldVisibility()
		if (!props.id) {
			approvedRequests.reload()
			if (route.query.expense_request) {
				expenseClaim.value.custom_expense_request = route.query.expense_request
			}
		}
		if (!props.id) expenseApprovers.reload()
		if (!expenseClaim.value.currency) {
			employeeCurrency.reload()
		}
		companyDetails.reload()
	},
})
formFields.reload()

useCurrencyConversion(
	formFields,
	expenseClaim,
	[
		"total_sanctioned_amount",
		"total_taxes_and_charges",
		"total_advance_amount",
		"grand_total",
		"total_claimed_amount"
	]
)

// resources & helper functions
const advances = createResource({
	url: "hrms.hr.doctype.expense_claim.expense_claim.get_advances",
	makeParams() {
		return { expense_claim: expenseClaim.value }
	},
	onSuccess(data) {
		selectAllocatedAdvances()
		addUnallocatedAdvances(data)
	},
})

function selectAllocatedAdvances() {
	if (props.id) {
		expenseClaim.value?.advances?.map((advance) => (advance.selected = true))
	} else {
		expenseClaim.value.advances = []
	}
}

function addUnallocatedAdvances(data) {
	// only show advances for selection in a draft claim
	const isDraft = expenseClaim.value?.docstatus == 0 || !expenseClaim.value?.docstatus
	if (!isDraft) return

	const allocatedAdvances = new Set(
		expenseClaim.value?.advances?.map((advance) => advance.employee_advance)
	)

	return data.forEach((advance) => {
		if (props.id && allocatedAdvances.has(advance.employee_advance)) return

		expenseClaim.value?.advances?.push({
			...advance,
			selected: false,
			allocated_amount: 0,
		})
	})
}

function onFormReloaded() {
	advances.reload()
}

// Department Head, HR Head and Accounts approvers come from the Employee
const expenseApprovers = createResource({
	url: "frappe.client.get_value",
	makeParams() {
		return {
			doctype: "Employee",
			fieldname: [
				"custom_expense_dept_head_approver",
				"custom_expense_hr_approver",
				"custom_expense_accounts_approver",
			],
			filters: { name: currEmployee.value },
		}
	},
	onSuccess(data) {
		expenseClaim.value.expense_approver = data?.custom_expense_dept_head_approver || ""
		expenseClaim.value.custom_expense_hr_approver = data?.custom_expense_hr_approver || ""
		expenseClaim.value.custom_expense_accounts_approver =
			data?.custom_expense_accounts_approver || ""
	},
})

// the employee's approved requests without a claim yet (the Expense Request picker)
const approvedRequests = createResource({
	url: `${REQUEST_API}.get_approved_requests`,
	makeParams() {
		return { employee: currEmployee.value }
	},
	onSuccess(data) {
		const field = formFields.data?.find((f) => f.fieldname === "custom_expense_request")
		if (!field) return
		const options = data.map((row) => ({
			label: `${row.name} : ${row.expense_category} - ${row.purpose || ""}`.slice(0, 80),
			value: row.name,
		}))
		// opened from a request: keep it in the list
		const current = expenseClaim.value.custom_expense_request
		if (current && !options.some((o) => o.value === current)) options.unshift({ label: current, value: current })
		field.documentList = options
	},
})

// the claim's details from the request (same mapping as the desk's Create Expense Claim)
const requestDetails = createResource({
	url: `${REQUEST_API}.make_expense_claim`,
	onSuccess(data) {
		const copy = [
			"custom_expense_request",
			"custom_expense_category",
			"custom_purpose_of_travel",
			"custom_from_place",
			"custom_to_place",
			"custom_travel_start_date",
			"custom_travel_end_date",
			"custom_mode_of_travel",
			"custom_distance_km",
			"remark",
			"custom_advance_given",
		]
		copy.forEach((field) => {
			if (data?.[field] !== undefined && data?.[field] !== null) expenseClaim.value[field] = data[field]
		})
		setFieldVisibility()
		calculateAdvanceBalance()
	},
})

const employeeCurrency = createResource({
	url: "frappe.client.get_value",
	makeParams() {
		return {
			doctype: "Employee",
			fieldname: ["salary_currency"],
			filters: { name: currEmployee.value },
		};
	},
	onSuccess(data) {
		if (data?.salary_currency) {
			expenseClaim.value.currency = data.salary_currency;
		}
	}
});

const companyDetails = createResource({
	url: "hrms.api.get_company_cost_center_and_expense_account",
	params: { company: expenseClaim.value.company },
	onSuccess(data) {
		expenseClaim.value.cost_center = data?.cost_center
		expenseClaim.value.payable_account =
			data?.default_expense_claim_payable_account
	},
})

const exchangeRate = createResource({
	url: "erpnext.setup.utils.get_exchange_rate",
	onSuccess(data) {
		expenseClaim.value.exchange_rate = data
	},
})

// form scripts
watch(
	() => expenseClaim.value.employee,
	(employee_id) => {
		if (props.id && employee_id !== currEmployee.value) {
			// if employee is not the current user, set form as read only
			setFormReadOnly()
		}
		currEmployee.value = employee_id
		if (!props.id) expenseApprovers.fetch()
		employeeCurrency.fetch()
	},
)

watch(
	() => expenseClaim.value.custom_expense_category,
	() => setFieldVisibility()
)

watch(
	() => expenseClaim.value.custom_expense_request,
	(request) => {
		if (!props.id && request) requestDetails.fetch({ source_name: request })
	}
)

watch(
	() => expenseClaim.value.company,
	(company) => {
		employeeCompany.value = company
		companyDetails.fetch({ company: employeeCompany.value })
	}
)

watch(
	() => expenseClaim.value.currency,
	() => setExchangeRate()
)

watch(
	() => expenseClaim.value.name,
	() => {
		advances.reload()
	},
	{ immediate: true }
)

watch(
	() => expenseClaim.value.advances,
	(_value) => {
		calculateTotalAdvance()
	},
	{ deep: true }
)

watch(
	() => expenseClaim.value.cost_center,
	() => {
		expenseClaim?.value?.expenses?.forEach((expense) => {
			expense.cost_center = expenseClaim.value.cost_center
		})
	}
)

// helper functions
function getFilteredFields(fields) {
	// reduce noise from the form view by excluding unnecessary fields
	// eg: employee and other details can be fetched from the session user
	const excludeFields = [
		"naming_series",
		"task",
		"taxes_and_charges_sb",
		"advance_payments_sb",
	]
	const extraFields = [
		"employee",
		"employee_name",
		"department",
		"company",
		"remark",
		"is_paid",
		"mode_of_payment",
		"clearance_date",
		"approval_status",
	]

	if (!props.id) excludeFields.push(...extraFields)

	return fields.filter((field) => {
		if (excludeFields.includes(field.fieldname)) return false

		if (field.fieldname?.startsWith("base_")) return false
		return true
	})
}

function applyFilters(field) {
	if (field.fieldname === "payable_account") {
		field.linkFilters = {
			report_type: "Balance Sheet",
			account_type: "Payable",
			company: expenseClaim.value.company,
			is_group: 0,
			account_currency: expenseClaim.value.currency,
		}
	} else if (field.fieldname === "cost_center") {
		field.linkFilters = {
			company: expenseClaim.value.company,
			is_group: 0,
		}
	} else if (field.fieldname === "project") {
		field.linkFilters = {
			company: expenseClaim.value.company,
		}
	}

	return field
}

function setFieldVisibility() {
	formFields.data?.forEach((field) => {
		if (travelFields.includes(field.fieldname)) {
			field.hidden = expenseClaim.value.custom_expense_category !== "Travel"
		}
	})
}

function addExpenseItem(item) {
	if (!expenseClaim.value.expenses) expenseClaim.value.expenses = []
	expenseClaim.value.expenses.push(item)
	calculateTotals()
	calculateTaxes()
	allocateAdvanceAmount()
}

function updateExpenseItem(item, idx) {
	expenseClaim.value.expenses[idx] = item
	calculateTotals()
	calculateTaxes()
	allocateAdvanceAmount()
}

function deleteExpenseItem(idx) {
	expenseClaim.value.expenses.splice(idx, 1)
	calculateTotals()
	calculateTaxes()
	allocateAdvanceAmount()
}

function addExpenseTax(item) {
	if (!expenseClaim.value.taxes) expenseClaim.value.taxes = []
	expenseClaim.value.taxes.push(item)
	calculateTaxes()
	allocateAdvanceAmount()
}

function updateExpenseTax(item, idx) {
	expenseClaim.value.taxes[idx] = item
	calculateTaxes()
	allocateAdvanceAmount()
}

function deleteExpenseTax(idx) {
	expenseClaim.value.taxes.splice(idx, 1)
	calculateTaxes()
	allocateAdvanceAmount()
}

function calculateTotals() {
	let total_claimed_amount = 0
	let total_sanctioned_amount = 0

	expenseClaim.value?.expenses?.forEach((item) => {
		// a line without a sanctioned amount counts what was claimed (never NaN)
		total_claimed_amount += parseFloat(item.amount) || 0
		total_sanctioned_amount += parseFloat(item.sanctioned_amount ?? item.amount) || 0
	})

	expenseClaim.value.total_claimed_amount = total_claimed_amount
	expenseClaim.value.total_sanctioned_amount = total_sanctioned_amount
	calculateAdvanceBalance()
	calculateGrandTotal()
}

// the advance Accounts gave on the Expense Request and what is left of it (the server sets the same on save)
function calculateAdvanceBalance() {
	const given = parseFloat(expenseClaim.value.custom_advance_given) || 0
	expenseClaim.value.custom_advance_balance = given
		? given - (parseFloat(expenseClaim.value.total_claimed_amount) || 0)
		: 0
}

function calculateTaxes() {
	let total_taxes_and_charges = 0

	expenseClaim.value?.taxes?.forEach((item) => {
		if (item.rate) {
			item.tax_amount =
				parseFloat(expenseClaim.value.total_sanctioned_amount) *
				parseFloat(item.rate / 100)
		}

		item.total =
			parseFloat(item.tax_amount) +
			parseFloat(expenseClaim.value.total_sanctioned_amount)
		total_taxes_and_charges += parseFloat(item.tax_amount)
	})
	expenseClaim.value.total_taxes_and_charges = total_taxes_and_charges
	calculateGrandTotal()
}

function calculateGrandTotal() {
	expenseClaim.value.grand_total =
		parseFloat(expenseClaim.value.total_sanctioned_amount || 0) +
		parseFloat(expenseClaim.value.total_taxes_and_charges || 0) -
		parseFloat(expenseClaim.value.total_advance_amount || 0)
}

function allocateAdvanceAmount() {
	// allocate reqd advance amount
	let amount_to_be_allocated =
		parseFloat(expenseClaim.value.total_sanctioned_amount) +
		parseFloat(expenseClaim.value.total_taxes_and_charges)

	if (!amount_to_be_allocated) return
	let total_advance_amount = 0

	expenseClaim?.value?.advances?.forEach((advance) => {
		if (amount_to_be_allocated >= parseFloat(advance.unclaimed_amount)) {
			advance.allocated_amount = parseFloat(advance.unclaimed_amount)
			amount_to_be_allocated -= parseFloat(advance.allocated_amount)
		} else {
			advance.allocated_amount = amount_to_be_allocated
			amount_to_be_allocated = 0
		}

		advance.selected = advance.allocated_amount > 0 ? true : false
		total_advance_amount += parseFloat(advance.allocated_amount)
	})
	expenseClaim.value.total_advance_amount = total_advance_amount
	calculateGrandTotal()
}

function calculateTotalAdvance() {
	// update total advance amount as per user selection & edited values
	let total_advance_amount = 0

	expenseClaim?.value?.advances?.forEach((advance) => {
		if (advance.selected || parseFloat(advance.allocated_amount) > 0) {
			total_advance_amount += parseFloat(advance.allocated_amount || 0)
		}
	})
	expenseClaim.value.total_advance_amount = total_advance_amount
	calculateGrandTotal()
}

function setFormReadOnly() {
	if (props.id && expenseClaim.value.expense_approver !== currEmployee.value) return
	formFields.data.map((field) => (field.read_only = true))
	isReadOnly.value = true
}

function validateForm() {
	// set selected advances
	if (!expenseClaim?.value?.advances) return

	expenseClaim.value.advances = expenseClaim?.value?.advances?.filter(
		(advance) => advance.selected
	)
	expenseClaim?.value?.expenses?.forEach((expense) => {
		expense.cost_center = expenseClaim.value.cost_center
	})
}

function setExchangeRate() {
	if (!expenseClaim.value.currency || !formFields.data) return
	const exchange_rate_field = formFields.data?.find(
		(field) => field.fieldname === "exchange_rate"
	)

	exchangeRate.fetch({
		from_currency: expenseClaim.value.currency,
		to_currency: companyCurrency.value,
	})
	if (exchange_rate_field) exchange_rate_field.hidden = 0
}
</script>
