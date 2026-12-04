<template>
	<ion-page>
		<ion-content :fullscreen="true">
			<FormView
				v-if="formFields.data"
				doctype="Compensatory Leave Request"
				v-model="compOffRequest"
				:isSubmittable="true"
				:fields="formFields.data"
				:id="props.id"
				@validateForm="validateForm"
			>
				<template #beforeFields>
					<div class="rounded-md bg-blue-50 p-3 text-sm text-blue-800">
						<template v-if="compOffRequest.docstatus === 1">
							{{ __("Approved - the comp off is added to your leave balance. Apply it from Leaves > Request a Leave with this leave type.") }}
						</template>
						<template v-else>
							{{ __("Worked on a holiday / off day, or beyond your working hours? Request comp off for that day. It goes to your leave approvers; once approved, the days are added to your leave balance and you can apply the leave.") }}
						</template>
					</div>
				</template>
			</FormView>
		</ion-content>
	</ion-page>
</template>

<script setup>
// arown 4 Dec 2026: HRMS Compensatory Leave Request in the app. Saving submits it to the employee's leave approvers
// (workflow like the leave, arown.approval_flow); the last approval submits it and HRMS creates / tops up the
// Compensatory Off Leave Allocation. Comp Off For: holiday / off day or extra working hours. Lists: arown.compensatory_leave.
import { IonPage, IonContent } from "@ionic/vue"
import { createResource } from "frappe-ui"
import { ref, watch, inject } from "vue"

import FormView from "@/components/FormView.vue"
import { compensatoryLeaveTypes } from "@/data/compensatoryLeaves"

const employee = inject("$employee")
const __ = inject("$translate")

const props = defineProps({
	id: {
		type: String,
		required: false,
	},
})

const compOffRequest = ref({})

const formFields = createResource({
	url: "hrms.api.get_doctype_fields",
	params: { doctype: "Compensatory Leave Request" },
	auto: true,
	transform(data) {
		// a new request is always the session employee's own; approvers / status / history are set by the server
		const approval = [
			"custom_approvers_section",
			"custom_leave_approver",
			"custom_leave_approver_l2",
			"custom_leave_approver_l3",
			"custom_leave_approver_l4",
			"custom_remarks",
			"workflow_state",
			"custom_approval_section",
			"custom_approval_history",
		]
		const hidden = ["employee", "employee_name", "department", "amended_from", "leave_allocation", ...approval]
		const fields = props.id
			? data.filter((field) => !["amended_from", "custom_approval_section", "custom_approval_history"].includes(field.fieldname))
			: data.filter((field) => !hidden.includes(field.fieldname))

		return fields.map((field) => {
			if (field.fieldname === "leave_type") field.reqd = 1
			if (field.fieldname === "half_day_date") field.hidden = true
			if (field.fieldname === "custom_extra_hours") field.hidden = true
			return field
		})
	},
	onSuccess() {
		setLeaveTypes()
	},
})

// only leave types marked "Is Compensatory"; the only one is picked for the employee
function setLeaveTypes() {
	const types = compensatoryLeaveTypes.data
	const field = formFields.data?.find((f) => f.fieldname === "leave_type")
	if (!field || !types) return
	field.documentList = types.map((t) => ({ label: t, value: t }))
	if (!props.id && !compOffRequest.value.leave_type && types.length === 1) {
		compOffRequest.value.leave_type = types[0]
	}
}
watch(() => compensatoryLeaveTypes.data, setLeaveTypes)

watch(
	() => employee?.data?.name,
	(employee_id) => {
		if (employee_id && !props.id) compOffRequest.value.employee = employee_id
	},
	{ immediate: true }
)

// someone else's request (HR) - read only; HR approves with the Submit button
watch(
	() => compOffRequest.value.employee,
	(employee_id) => {
		if (props.id && employee_id && employee_id !== employee.data.name) {
			formFields.data?.forEach((field) => (field.read_only = true))
		}
	}
)

watch(
	() => compOffRequest.value.work_from_date,
	(from_date) => {
		if (from_date && !compOffRequest.value.work_end_date) {
			compOffRequest.value.work_end_date = from_date
		}
	}
)

watch(
	() => [compOffRequest.value.work_from_date, compOffRequest.value.work_end_date],
	([from_date, to_date]) => {
		const field = formFields.data?.find((f) => f.fieldname === "work_from_date")
		if (field) {
			field.error_message =
				from_date && to_date && from_date > to_date ? __("Work End Date cannot be before Work From Date") : ""
		}
		setHalfDayDate()
	}
)

watch(() => compOffRequest.value.half_day, setHalfDayDate)

// Extra Hours Worked only for "Extra Working Hours" (FormView does not evaluate depends_on)
watch(
	() => [compOffRequest.value.custom_comp_off_for, formFields.data],
	() => {
		const field = formFields.data?.find((f) => f.fieldname === "custom_extra_hours")
		if (!field) return
		const extra = compOffRequest.value.custom_comp_off_for === "Extra Working Hours"
		field.hidden = !extra
		field.reqd = extra
	},
	{ immediate: true }
)

function setHalfDayDate() {
	const field = formFields.data?.find((f) => f.fieldname === "half_day_date")
	if (!field) return
	const half_day = Boolean(compOffRequest.value.half_day)
	field.hidden = !half_day
	field.reqd = half_day
	field.minDate = compOffRequest.value.work_from_date
	field.maxDate = compOffRequest.value.work_end_date
	if (!half_day) return
	if (compOffRequest.value.work_from_date === compOffRequest.value.work_end_date) {
		compOffRequest.value.half_day_date = compOffRequest.value.work_from_date
	}
}

function validateForm() {
	if (!props.id) compOffRequest.value.employee = employee.data.name
	setHalfDayDate()
}
</script>
