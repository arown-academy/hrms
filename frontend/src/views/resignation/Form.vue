<template>
	<ion-page>
		<ion-content :fullscreen="true">
			<FormView
				v-if="formFields.data"
				doctype="Employee Resignation"
				v-model="resignation"
				:isSubmittable="true"
				:fields="formFields.data"
				:id="props.id"
				:showAttachmentView="true"
				@validateForm="validateForm"
			>
				<!-- exit process (arown/exit_process.py): exit interview, clearance progress -->
				<template #beforeFields>
					<ExitProcessPanel v-if="props.id" :resignation="props.id" />
				</template>
			</FormView>
		</ion-content>
	</ion-page>
</template>

<script setup>
// Employee Resignation (arown): the employee puts their resignation; Reporting Manager -> HR approve
// (Employee Resignation Workflow). Approved -> the Employee gets the resignation / relieving date and reason.
import { IonPage, IonContent } from "@ionic/vue"
import { createResource, toast } from "frappe-ui"
import { ref, watch, inject } from "vue"
import { useRouter } from "vue-router"

import FormView from "@/components/FormView.vue"
import ExitProcessPanel from "@/components/ExitProcessPanel.vue"

const router = useRouter()
const __ = inject("$translate")
const dayjs = inject("$dayjs")
const employee = inject("$employee")

const props = defineProps({
	id: {
		type: String,
		required: false,
	},
})

const API = "arown.arown.doctype.employee_resignation.employee_resignation"
const TODAY = dayjs().format("YYYY-MM-DD")

const resignation = ref({
	employee: employee.data.name,
	employee_name: employee.data.employee_name,
	company: employee.data.company,
	department: employee.data.department,
	designation: employee.data.designation,
	resignation_date: TODAY,
})

// set by the server / approvers: not on a new resignation
const SERVER_FIELDS = ["status", "relieving_date", "remarks", "notice_end_date"]
const EMPLOYEE_DETAILS = ["employee", "employee_name", "department", "designation", "company", "date_of_joining"]
// user ids / internals; the form shows the approvers' names
const HIDDEN = [
	"manager_approver",
	"hr_approver",
	"employee_user",
	"workflow_state",
	"history_section",
	"custom_approval_history",
]
// what the employee wrote: fixed once submitted (the server refuses changes too)
const EMPLOYEE_FIELDS = ["resignation_date", "expected_relieving_date", "reason", "resignation_letter"]
const EMPLOYEE_STATES = ["Draft", "Rejected"]
const NOT_SET = "Not set - ask HR"

const formFields = createResource({
	url: "hrms.api.get_doctype_fields",
	params: { doctype: "Employee Resignation" },
	transform(data) {
		const exclude = [...HIDDEN]
		if (!props.id) exclude.push(...EMPLOYEE_DETAILS, ...SERVER_FIELDS)
		return data
			.filter((field) => !exclude.includes(field.fieldname))
			.map((field) => {
				if (field.fieldname === "resignation_date") field.default = TODAY
				return field
			})
	},
	onSuccess() {
		if (props.id) return
		defaults.fetch({ employee: employee.data.name })
	},
})
formFields.reload()

// notice period + approvers of the employee before saving; an open resignation is opened instead of a second one
const defaults = createResource({
	url: `${API}.get_resignation_defaults`,
	onSuccess(data) {
		if (data?.active_resignation) {
			toast({
				title: __("Resignation in progress"),
				text: __("You already have resignation {0}", [data.active_resignation]),
				icon: "alert-circle",
				position: "bottom-center",
				iconClasses: "text-orange-500",
			})
			router.replace({ name: "EmployeeResignationDetailView", params: { id: data.active_resignation } })
			return
		}
		resignation.value.notice_period_days = data?.notice_period_days || 0
		resignation.value.manager_approver_name = data?.manager_approver_name || __("Not set - ask HR")
		resignation.value.hr_approver_name = data?.hr_approver_name || __(NOT_SET)
		setLastWorkingDay()
	},
})

// last working day follows Resignation Date + Notice Period until the employee picks another day
let suggestedLastDay = null
function setLastWorkingDay() {
	const doc = resignation.value
	if (!doc.resignation_date || doc.docstatus) return
	const end = dayjs(doc.resignation_date)
		.add(Number(doc.notice_period_days || 0), "day")
		.format("YYYY-MM-DD")
	if (!doc.expected_relieving_date || doc.expected_relieving_date === suggestedLastDay) {
		doc.expected_relieving_date = end
	}
	suggestedLastDay = end
	if (props.id) doc.notice_end_date = end
}

function setFieldState() {
	const doc = resignation.value
	const user = employee.data.user_id
	const withEmployee = !props.id || EMPLOYEE_STATES.includes(doc.workflow_state || "Draft")
	const pendingWith = {
		"Pending Manager Approval": doc.manager_approver,
		"Pending HR Approval": doc.hr_approver,
	}[doc.workflow_state]

	formFields.data?.forEach((field) => {
		if (EMPLOYEE_FIELDS.includes(field.fieldname)) {
			field.read_only = withEmployee ? 0 : 1
		} else if (field.fieldname === "relieving_date") {
			// HR sets it while approving; empty = the requested last working day
			field.read_only = doc.workflow_state === "Pending HR Approval" && user === doc.hr_approver ? 0 : 1
			field.hidden = !doc.relieving_date && field.read_only ? 1 : 0
		} else if (field.fieldname === "remarks") {
			field.read_only = pendingWith && user === pendingWith ? 0 : 1
			field.hidden = !doc.remarks && field.read_only ? 1 : 0
		} else if (field.fieldname === "expected_relieving_date") {
			field.minDate = doc.resignation_date
		}
	})
}

watch(
	() => [resignation.value.resignation_date, resignation.value.notice_period_days],
	() => {
		setLastWorkingDay()
		setFieldState()
	}
)
watch(
	() => [resignation.value.workflow_state, resignation.value.name, formFields.data],
	() => setFieldState(),
	{ immediate: true }
)

function validateForm() {
	if (!props.id) resignation.value.employee = employee.data.name
	// placeholders shown before saving; the server sets the real names
	if (resignation.value.hr_approver_name === __(NOT_SET)) resignation.value.hr_approver_name = ""
	if (resignation.value.manager_approver_name === __("Not set - ask HR"))
		resignation.value.manager_approver_name = ""
}
</script>
