<template>
	<div
		v-if="actions.length > 0"
		:class="[
			props.view === 'form'
				? 'px-4 pt-4 pb-4 standalone:pb-safe-bottom sm:w-96 bg-white sticky bottom-0 w-full drop-shadow-xl z-40 border-t rounded-t-lg'
				: 'flex w-full flex-row items-center justify-between gap-3 sticky bottom-0 border-t z-[100] p-4',
		]"
	>
		<Button
			v-if="props.view === 'form' || actions.length > 2"
			@click="showTransitions()"
			class="w-full rounded py-5 text-base disabled:bg-gray-700 disabled:text-white"
			variant="solid"
		>
			<template #prefix>
				<FeatherIcon name="chevron-up" class="w-4" />
			</template>
			{{ __("Actions") }}
		</Button>

		<template v-else>
			<Button
				v-for="action in actions"
				class="w-full py-5"
				:variant="action.variant"
				:theme="action.theme"
				@click="applyWorkflow({ workflowAction: action.text })"
			>
				<template #prefix v-if="action.featherIcon">
					<FeatherIcon :name="action.featherIcon" class="w-4" />
				</template>
				{{ __(action.text, null, props.doc?.doctype) }}
			</Button>
		</template>
	</div>

	<!-- the approver whose turn it is may correct the fields first (views/requests/RequestEdit.vue) -->
	<div v-if="canEdit && doc.name" class="w-full px-4 py-3 bg-white">
		<Button class="w-full py-5" variant="subtle" @click="editDetails">
			<template #prefix><FeatherIcon name="edit-2" class="w-4" /></template>
			{{ __("Edit details") }}
		</Button>
	</div>

	<ion-action-sheet
		:buttons="actions"
		:is-open="showActionSheet"
		@didDismiss="applyWorkflow({ event: $event })"
	>
	</ion-action-sheet>
</template>

<script setup>
import { IonActionSheet, modalController } from "@ionic/vue"
import { computed, ref, onMounted, inject } from "vue"
import { createResource, FeatherIcon } from "frappe-ui"
import { useRouter } from "vue-router"

const props = defineProps({
	doc: {
		type: Object,
		required: true,
	},
	workflow: {
		type: Object,
		required: false,
	},
	view: {
		type: String,
		default: "form",
		validator: (value) => ["form", "actionSheet"].includes(value),
	},
})

const emit = defineEmits(["workflow-applied"])

let showActionSheet = ref(false)
let actions = ref([])

const __ = inject("$translate")

const getTransitions = async () => {
	const transitions = await props.workflow.getTransitions(props.doc)
	actions.value = transitions.map((transition) => {
		let role = ""
		let theme = "gray"
		let variant = "subtle"
		let icon = ""
		let actionLabel = transition.toLowerCase()

		if (actionLabel.includes("reject") || actionLabel.includes("cancel")) {
			role = "destructive"
			theme = "red"
			variant = "subtle"
			icon = "x"
		} else if (actionLabel.includes("approve")) {
			theme = "green"
			variant = "solid"
			icon = "check"
		}

		return {
			text: __(transition, null, props.doc?.doctype),
			role: role,
			theme: theme,
			variant: variant,
			featherIcon: icon,
			data: {
				action: transition,
			},
		}
	})
}

const showTransitions = () => {
	if (actions.value?.length > 0) {
		// always add last action for dismissing the modal
		actions.value.push({
			text: __("Dismiss"),
			role: "cancel",
		})
	}

	showActionSheet.value = true
}

const applyWorkflow = async ({ event = "", workflowAction = "" }) => {
	const action = workflowAction || event.detail.data?.action
	if (action) {
		await props.workflow.applyWorkflow(props.doc, action)
		modalController.dismiss()
		emit("workflow-applied")
	}

	showActionSheet.value = false
}

const router = useRouter()
const canEdit = ref(false)
const checkEdit = createResource({
	url: "arown_lms.api.requests.can_edit",
	onSuccess: (data) => (canEdit.value = Boolean(data)),
})
function editDetails() {
	modalController.dismiss().catch(() => {})
	router.push({ name: "RequestEditView", params: { doctype: props.doc.doctype, id: props.doc.name } })
}

onMounted(() => {
	getTransitions()
	if (props.doc?.doctype && props.doc?.name) checkEdit.fetch({ doctype: props.doc.doctype, name: props.doc.name })
})
</script>

<style scoped>
ion-action-sheet {
	--button-color: var(--text-gray-500);
}
</style>
