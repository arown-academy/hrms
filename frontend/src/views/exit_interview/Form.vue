<template>
	<ion-page>
		<ion-content :fullscreen="true">
			<FormView
				v-if="formFields.data"
				doctype="Employee Exit Interview"
				v-model="exitInterview"
				:isSubmittable="false"
				:fields="formFields.data"
				:id="props.id"
				:showAttachmentView="false"
			/>
		</ion-content>
	</ion-page>
</template>

<script setup>
// Employee Exit Interview (arown): the "Exit Interview Format" the employee fills after HR approves the resignation.
// Saving it starts the clearance; after that only HR can change it (read-only here).
import { IonPage, IonContent } from "@ionic/vue"
import { createResource } from "frappe-ui"
import { ref } from "vue"
import { useRouter } from "vue-router"

import FormView from "@/components/FormView.vue"

const props = defineProps({
	id: { type: String, required: false },
	resignation: { type: String, required: false },
})
const router = useRouter()

const API = "arown.arown.doctype.employee_exit_interview.employee_exit_interview"
const HIDDEN = ["employee_user", "self_declaration_text"]
const HEADER = ["resignation", "employee", "employee_name", "designation", "department", "date_of_joining",
	"last_working_day", "years_of_service", "submitted_on"]
const DECLARATION =
	"I hereby certify that I do not have copies of unauthorized Arown Academy or associates' data in my possession, " +
	"that I have completed all the necessary action required prior to my departure and that I have returned all Arown " +
	"Academy owned equipment and materials previously held in my possession (including computer hardware, software, " +
	"manuals and stationery). I am aware that all my rights to access the premises or services will be discontinued from my relieving."

const exitInterview = ref({ resignation: props.resignation, nature_of_leaving: "Resignation", self_declaration: 0 })

const formFields = createResource({
	url: "hrms.api.get_doctype_fields",
	params: { doctype: "Employee Exit Interview" },
	transform(data) {
		return data
			.filter((field) => !HIDDEN.includes(field.fieldname))
			.map((field) => {
				if (HEADER.includes(field.fieldname) || props.id) field.read_only = 1
				if (field.fieldname === "self_declaration") field.label = DECLARATION
				return field
			})
	},
	onSuccess() {
		if (!props.id && props.resignation) defaults.fetch({ resignation: props.resignation })
	},
})
formFields.reload()

const defaults = createResource({
	url: `${API}.get_new_defaults`,
	onSuccess(data) {
		if (data?.existing) {
			router.replace({ name: "EmployeeExitInterviewDetailView", params: { id: data.existing } })
			return
		}
		const { existing, workflow_state, ...values } = data
		Object.assign(exitInterview.value, values)
	},
})
</script>
