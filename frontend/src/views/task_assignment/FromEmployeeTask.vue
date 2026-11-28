<template>
	<BaseLayout>
		<template #body>
			<!-- old Employee Task links (notifications before 21 Nov 2026) -> the Task Assignment the sheet moved to -->
			<div class="p-4">
				<div v-if="error" class="rounded-lg bg-red-50 p-3 text-sm text-red-600">{{ error }}</div>
				<div v-else class="rounded-lg bg-white p-6 text-center text-sm text-gray-500 shadow-sm">{{ __("Opening your tasks...") }}</div>
			</div>
		</template>
	</BaseLayout>
</template>

<script setup>
import { inject, onMounted, ref } from "vue"
import { useRouter } from "vue-router"

import BaseLayout from "@/components/BaseLayout.vue"
import { get } from "./api"

const __ = inject("$translate")
const router = useRouter()
const props = defineProps({ id: { type: String, required: true } })
const error = ref("")

onMounted(async () => {
	try {
		const name = await get("get_for_employee_task", { name: props.id })
		router.replace({ name: "TaskAssignmentDetailView", params: { id: name } })
	} catch (e) {
		error.value = e.message
	}
})
</script>
