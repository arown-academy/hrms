<template>
	<div v-if="progress.data && show" class="flex flex-col gap-3 rounded-lg border bg-white p-4">
		<div class="text-base font-semibold text-gray-900">{{ __("Exit Process") }}</div>

		<template v-if="p.state === 'Exit Interview Pending'">
			<p class="text-sm text-gray-700">
				{{ p.can_fill_exit_interview
					? __("Your resignation is approved. Please fill the Exit Interview form - your clearance starts after that.")
					: __("Waiting for the employee to fill the Exit Interview form.") }}
			</p>
			<Button
				v-if="p.can_fill_exit_interview"
				variant="solid"
				class="w-full py-5 text-base"
				@click="router.push({ name: 'EmployeeExitInterviewFormView', params: { resignation } })"
			>
				{{ __("Fill Exit Interview") }}
			</Button>
		</template>

		<Button
			v-if="p.exit_interview && (p.is_employee || p.is_hr)"
			variant="subtle"
			@click="router.push({ name: 'EmployeeExitInterviewDetailView', params: { id: p.exit_interview } })"
		>
			{{ __("View Exit Interview") }}
		</Button>

		<template v-if="c">
			<div class="flex items-center justify-between text-sm">
				<span class="text-gray-700">{{ __("Clearance") }} {{ c.name }}</span>
				<span
					class="rounded-full px-2 py-0.5 text-xs font-medium"
					:class="c.status === 'Completed' ? 'bg-green-100 text-green-700' : 'bg-orange-100 text-orange-700'"
				>
					{{ c.status === "Completed" ? __("Completed") : __("Signed {0}", [c.signed_count]) }}
				</span>
			</div>
			<p v-if="c.asset_handover" class="text-sm text-gray-700">
				{{ __("Asset handover: {0}", [__(c.handover_state || "")]) }}
				<template v-if="c.recovery_amount">
					<br />
					<span :class="c.recovery_paid ? 'text-green-700' : 'font-semibold text-red-600'">
						{{ __("Recovery charge {0} - {1}", [c.recovery_amount, c.recovery_paid ? __("paid") : __("please pay to Accounts")]) }}
					</span>
				</template>
			</p>
			<p v-else class="text-sm text-gray-500">{{ __("No company assets to hand over.") }}</p>
			<div class="divide-y rounded border">
				<div v-for="s in c.sections" :key="s.key" class="flex items-center justify-between px-3 py-2 text-sm">
					<div class="min-w-0">
						<div class="font-medium text-gray-900">{{ s.label }}</div>
						<div class="truncate text-xs text-gray-500">{{ s.signatory || __("Not set") }}</div>
					</div>
					<span v-if="s.signed_on" class="text-xs font-medium text-green-700">✔ {{ __("Signed") }}</span>
					<span v-else class="text-xs font-medium text-orange-600">{{ __("Pending") }}</span>
				</div>
			</div>
			<Button v-if="c.sections.some((s) => s.mine)" variant="solid" @click="openDesk(c.name)">
				{{ __("Sign your section (opens desk)") }}
			</Button>
		</template>
	</div>
</template>

<script setup>
// Exit process status on the resignation (arown.exit_process.get_exit_progress): fill the exit interview, follow the
// clearance (asset handover, recovery, department sign-offs). Signing happens in desk.
import { computed, inject } from "vue"
import { useRouter } from "vue-router"
import { createResource } from "frappe-ui"

const props = defineProps({ resignation: { type: String, required: true } })
const __ = inject("$translate")
const router = useRouter()

const progress = createResource({
	url: "arown.exit_process.get_exit_progress",
	params: { resignation: props.resignation },
	auto: true,
})
const p = computed(() => progress.data || {})
const c = computed(() => p.value.clearance)
const show = computed(() =>
	["Exit Interview Pending", "Clearance Pending", "Completed"].includes(p.value.state) || c.value
)

function openDesk(name) {
	window.open(`/app/employee-clearance/${encodeURIComponent(name)}`, "_blank")
}
</script>
