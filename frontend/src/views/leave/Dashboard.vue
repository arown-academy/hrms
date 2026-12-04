<template>
	<BaseLayout :pageTitle="__('Leaves & Holidays')">
		<template #body>
			<div class="flex flex-col items-center mt-7 mb-7 py-4">
				<LeaveBalance />

				<div class="flex flex-col gap-7 mt-5 px-4 w-full">
					<router-link
						:to="{ name: 'LeaveApplicationFormView' }"
						v-slot="{ navigate }"
					>
						<Button
							@click="navigate"
							variant="solid"
							class="py-5 text-base w-full"
						>
							{{ __("Request a Leave") }}
						</Button>
					</router-link>
					<div>
						<div class="text-lg text-gray-800 font-bold">{{ __('Recent Leaves') }} </div>
						<RequestList
							:component="markRaw(LeaveRequestItem)"
							:items="myLeaves.data"
							:addListButton="true"
							listButtonRoute="LeaveApplicationListView"
						/>
					</div>
					<!-- arown 4 Dec 2026: comp off = Compensatory Leave Request (HR approves -> leave balance) -->
					<div>
						<div class="text-lg text-gray-800 font-bold">{{ __("Comp Off Requests") }}</div>
						<RequestList
							:component="markRaw(CompensatoryLeaveRequestItem)"
							:items="myCompOffRequests.data?.slice(0, 5)"
							:addListButton="true"
							listButtonRoute="CompensatoryLeaveRequestListView"
							:emptyStateMessage="__('Worked on a holiday? Request comp off for that day.')"
						/>
						<router-link
							:to="{ name: 'CompensatoryLeaveRequestFormView' }"
							v-slot="{ navigate }"
						>
							<Button @click="navigate" variant="subtle" class="py-5 text-base w-full mt-3">
								{{ __("Request Comp Off") }}
							</Button>
						</router-link>
					</div>
					<Holidays />
				</div>
			</div>
		</template>
	</BaseLayout>
</template>

<script setup>
import { markRaw } from "vue"

import BaseLayout from "@/components/BaseLayout.vue"
import LeaveBalance from "@/components/LeaveBalance.vue"
import RequestList from "@/components/RequestList.vue"
import LeaveRequestItem from "@/components/LeaveRequestItem.vue"
import Holidays from "@/components/Holidays.vue"

import { myLeaves } from "@/data/leaves"
import CompensatoryLeaveRequestItem from "@/components/CompensatoryLeaveRequestItem.vue"
import { myCompOffRequests } from "@/data/compensatoryLeaves"
</script>
