<template>
	<BaseLayout :pageTitle="__('Warnings')">
		<template #body>
			<div class="flex flex-col gap-4 p-4">
				<p v-if="warnings.loading && !warnings.data" class="text-sm text-gray-500">{{ __("Loading...") }}</p>
				<p v-if="warnings.error" class="rounded-lg bg-red-50 p-3 text-sm text-red-700">{{ __("Could not load the warnings") }}</p>
				<template v-if="warnings.data">
					<template v-for="group in groups" :key="group.title">
						<p class="text-base font-semibold text-gray-900">{{ group.title }}</p>
						<p v-if="!group.rows.length" class="text-sm text-gray-500">{{ __("No warnings") }}</p>
						<div
							v-for="w in group.rows"
							:key="w.name"
							class="flex flex-col gap-1 rounded-lg bg-white p-4 shadow-sm"
							:class="w.name === id ? 'ring-2 ring-yellow-400' : ''"
						>
							<p class="text-sm font-semibold text-gray-900">{{ group.team ? `${w.employee_name} · ` : "" }}{{ w.subject }}</p>
							<p class="text-xs text-gray-500">{{ dayjs(w.warning_date).format("D MMM YYYY") }}<template v-if="w.issued_by_name"> · {{ w.issued_by_name }}</template></p>
							<p class="whitespace-pre-line text-sm text-gray-800">{{ w.message }}</p>
							<p v-if="w.remarks" class="whitespace-pre-line text-sm text-gray-600">{{ __("Remarks: {0}", [w.remarks]) }}</p>
						</div>
					</template>
				</template>
			</div>
		</template>
	</BaseLayout>
</template>

<script setup>
// Warnings given to me and to the people who report to me (arown_lms.api.warnings) - read only.
import { createResource } from "frappe-ui"
import { computed, inject } from "vue"

import BaseLayout from "@/components/BaseLayout.vue"

// set when opened from a notification
defineProps({ id: { type: String, required: false } })
const __ = inject("$translate")
const dayjs = inject("$dayjs")

const warnings = createResource({ url: "arown_lms.api.warnings.get_warnings", auto: true })
const groups = computed(() => [
	{ title: __("Given to me"), rows: warnings.data?.mine || [], team: false },
	...(warnings.data?.team?.length ? [{ title: __("Given to my team"), rows: warnings.data.team, team: true }] : []),
])
</script>
