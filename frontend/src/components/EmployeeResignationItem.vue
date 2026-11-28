<template>
	<ListItem
		:isTeamRequest="props.isTeamRequest"
		:employee="props.doc.employee"
		:employeeName="props.doc.employee_name"
	>
		<template #left>
			<ResignationIcon class="h-5 w-5 text-gray-500" />
			<div class="flex flex-col items-start gap-1.5">
				<div class="text-base font-normal text-gray-800">
					{{ __("Resignation") }}
				</div>
				<div class="text-xs font-normal text-gray-500">
					<span>{{ __("Last day {0}", [lastDay]) }}</span>
					<template v-if="props.doc.reason">
						<span class="whitespace-pre"> &middot; </span>
						<span>{{ __(props.doc.reason) }}</span>
					</template>
				</div>
			</div>
		</template>
		<template #right>
			<Badge
				variant="outline"
				:theme="statusMap[status] || 'gray'"
				:label="__(status, null, 'Employee Resignation')"
				size="md"
			/>
			<FeatherIcon name="chevron-right" class="h-5 w-5 text-gray-500" />
		</template>
	</ListItem>
</template>

<script setup>
// Employee Resignation (arown): Reporting Manager -> HR approve
import { FeatherIcon, Badge } from "frappe-ui"
import { computed, inject } from "vue"

import ListItem from "@/components/ListItem.vue"
import ResignationIcon from "@/components/icons/ResignationIcon.vue"

const dayjs = inject("$dayjs")
const __ = inject("$translate")
const props = defineProps({
	doc: {
		type: Object,
	},
	isTeamRequest: {
		type: Boolean,
		default: false,
	},
	workflowStateField: {
		type: String,
		required: false,
	},
})

const statusMap = {
	Draft: "gray",
	"Pending Manager Approval": "orange",
	"Pending HR Approval": "orange",
	Approved: "green",
	Rejected: "red",
	Withdrawn: "gray",
	Cancelled: "red",
}

const status = computed(() => {
	if (props.doc.docstatus === 2 || props.doc.status === "Cancelled") return "Cancelled"
	return props.doc.workflow_state || props.doc.status || "Draft"
})

// approved = the relieving date HR set; else the day the employee asked for
const lastDay = computed(() => {
	const date = props.doc.relieving_date || props.doc.expected_relieving_date
	return date ? dayjs(date).format("D MMM YYYY") : "-"
})
</script>
