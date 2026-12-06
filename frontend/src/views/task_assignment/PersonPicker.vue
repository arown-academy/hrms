<template>
	<!-- searchable person list (6 Dec 2026, user: in New Task typing a name showed nobody - the old search box only
	filtered a separate dropdown). Typing filters by name, ID, designation / department and course; tap = pick. -->
	<div class="flex flex-col gap-1">
		<div
			v-if="selected"
			class="flex items-center justify-between gap-2 rounded-lg border border-gray-900 bg-gray-50 px-3 py-2"
		>
			<div class="min-w-0">
				<p class="truncate text-sm font-medium">{{ selected.label }}</p>
				<p class="truncate text-xs text-gray-500">{{ selected.sub }}</p>
			</div>
			<button type="button" class="shrink-0 px-1 text-lg text-gray-500" :aria-label="__('Change')" @click="clear">×</button>
		</div>
		<template v-else>
			<input
				v-model="query"
				type="search"
				class="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
				:placeholder="placeholder || __('Search a person')"
				@focus="open = true"
			/>
			<div v-if="open" class="max-h-64 overflow-y-auto rounded-lg border border-gray-200 bg-white shadow-sm">
				<p v-if="loading" class="px-3 py-3 text-sm text-gray-500">{{ __("Loading...") }}</p>
				<p v-else-if="!matches.length" class="px-3 py-3 text-sm text-gray-500">{{ __("Nobody found") }}</p>
				<button
					v-for="p in matches"
					:key="p.value"
					type="button"
					class="flex w-full flex-col border-b border-gray-100 px-3 py-2 text-left last:border-b-0 active:bg-gray-100"
					@click="pick(p)"
				>
					<span class="text-sm">{{ p.label }}</span>
					<span class="text-xs text-gray-500">{{ p.sub }}</span>
				</button>
			</div>
		</template>
	</div>
</template>

<script setup>
import { computed, inject, ref } from "vue"

const __ = inject("$translate")
const props = defineProps({
	modelValue: { type: String, default: "" },
	// [{ value, label, sub, search }]
	options: { type: Array, default: () => [] },
	loading: Boolean,
	placeholder: String,
})
const emit = defineEmits(["update:modelValue"])

const query = ref("")
const open = ref(false)

const selected = computed(() => props.options.find((o) => o.value === props.modelValue))
const matches = computed(() => {
	const words = query.value.trim().toLowerCase().split(/\s+/).filter(Boolean)
	const list = words.length ? props.options.filter((o) => words.every((w) => o.search.includes(w))) : props.options
	return list.slice(0, 60)
})

function pick(p) {
	emit("update:modelValue", p.value)
	query.value = ""
	open.value = false
}
function clear() {
	emit("update:modelValue", "")
	open.value = true
}
</script>
