<template>
	<ListItem
		:isTeamRequest="props.isTeamRequest"
		:employee="props.doc.employee"
		:employeeName="props.doc.employee_name"
	>
		<template #left>
			<LeaveIcon class="h-5 w-5 text-gray-500" />
			<div class="flex flex-col items-start gap-1.5">
				<div class="text-base font-normal text-gray-800">
					{{ props.doc.custom_comp_off_for === "Extra Working Hours" ? __("Comp Off - Extra Hours") : __("Comp Off - Holiday") }}
				</div>
				<div class="text-xs font-normal text-gray-500">
					<span>{{ __("Worked on") }} {{ props.doc.work_dates || getWorkDates(props.doc) }}</span>
					<span v-if="props.doc.custom_extra_hours">
						<span class="whitespace-pre"> &middot; </span>
						<span class="whitespace-nowrap">{{ __("{0} h extra", [props.doc.custom_extra_hours]) }}</span>
					</span>
					<span v-if="days">
						<span class="whitespace-pre"> &middot; </span>
						<span class="whitespace-nowrap">{{ __("{0}d", [days]) }}</span>
					</span>
				</div>
			</div>
		</template>
		<template #right>
			<Badge variant="outline" :theme="colorMap[status]" :label="__(status)" size="md" />
			<FeatherIcon name="chevron-right" class="h-5 w-5 text-gray-500" />
		</template>
	</ListItem>
</template>

<script setup>
import { computed } from "vue"
import { Badge, FeatherIcon } from "frappe-ui"

import ListItem from "@/components/ListItem.vue"
import LeaveIcon from "@/components/icons/LeaveIcon.vue"
import { getWorkDates, getCompOffDays, getCompOffStatus } from "@/data/compensatoryLeaves"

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

const status = computed(() =>
	props.workflowStateField && props.doc[props.workflowStateField]
		? props.doc[props.workflowStateField]
		: getCompOffStatus(props.doc)
)
const days = computed(() => getCompOffDays(props.doc))

const colorMap = {
	Draft: "gray",
	"Pending L1 Approval": "orange",
	"Pending L2 Approval": "orange",
	"Pending L3 Approval": "orange",
	"Pending L4 Approval": "orange",
	Approved: "green",
	Rejected: "red",
	Cancelled: "red",
}
</script>
