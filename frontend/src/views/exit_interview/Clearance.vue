<template>
	<ion-page>
		<ion-content :fullscreen="true">
			<div class="flex flex-col gap-4 bg-gray-50 p-4 min-h-full">
				<div class="flex items-center gap-2">
					<Button variant="ghost" class="!px-0" @click="router.back()">
						<FeatherIcon name="chevron-left" class="h-5 w-5" />
					</Button>
					<h2 class="text-xl font-semibold text-gray-900">{{ __("Exit Clearance") }}</h2>
				</div>
				<ExitProcessPanel v-if="clearance.data?.resignation" :resignation="clearance.data.resignation" />
				<p v-else-if="clearance.error" class="text-sm text-red-600">{{ __("You cannot open this clearance.") }}</p>
			</div>
		</ion-content>
	</ion-page>
</template>

<script setup>
// Notification target for Employee Clearance: the exit process status of its resignation.
import { IonPage, IonContent } from "@ionic/vue"
import { createResource, FeatherIcon } from "frappe-ui"
import { inject } from "vue"
import { useRouter } from "vue-router"

import ExitProcessPanel from "@/components/ExitProcessPanel.vue"

const props = defineProps({ id: { type: String, required: true } })
const __ = inject("$translate")
const router = useRouter()

const clearance = createResource({
	url: "frappe.client.get_value",
	params: { doctype: "Employee Clearance", filters: { name: props.id }, fieldname: "resignation" },
	auto: true,
})
</script>
