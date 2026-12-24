<template>
	<BaseLayout :pageTitle="__('Edit details')">
		<template #body>
			<div class="flex flex-col gap-4 p-4 pb-32">
				<p v-if="!form.data && !form.error" class="text-sm text-gray-500">{{ __("Loading...") }}</p>
				<p v-if="error" class="whitespace-pre-line rounded-lg bg-red-50 p-3 text-sm text-red-700">{{ error }}</p>
				<template v-if="form.data">
					<p class="text-sm text-gray-600">{{ __("{0}: your changes are saved in the history and the employee is told. Approve or reject after saving.", [form.data.name]) }}</p>
					<div class="flex flex-col gap-4 rounded-lg bg-white p-4 shadow-sm">
						<template v-for="f in fields" :key="f.fieldname">
							<!-- child table: one card per row -->
							<div v-if="f.type === 'table'" class="flex flex-col gap-2">
								<p class="text-sm text-gray-700">{{ f.label }}</p>
								<div v-for="(row, i) in values[f.fieldname]" :key="row.name || i" class="flex flex-col gap-3 rounded-lg border p-3">
									<FormField v-for="c in f.columns.filter((c) => c.type !== 'attach')" :key="c.fieldname" v-bind="fieldProps(c)" v-model="row[c.fieldname]" />
									<a v-for="c in f.columns.filter((c) => c.type === 'attach' && row[c.fieldname])" :key="c.fieldname" :href="row[c.fieldname]" target="_blank" class="text-sm text-blue-600 underline">{{ c.label }}</a>
									<button type="button" class="self-end text-sm text-red-600" @click="values[f.fieldname].splice(i, 1)">{{ __("Remove row") }}</button>
								</div>
								<button type="button" class="self-start text-sm font-medium text-gray-900" @click="values[f.fieldname].push({})">+ {{ __("Add row") }}</button>
							</div>
							<a v-else-if="f.type === 'attach'" v-show="values[f.fieldname]" :href="values[f.fieldname]" target="_blank" class="text-sm text-blue-600 underline">{{ f.label }}</a>
							<FormField v-else v-bind="fieldProps(f)" v-model="values[f.fieldname]" />
						</template>
					</div>

					<!-- what this approval step asks for: accountant, amount as per policy -->
					<div v-if="form.data.step_fields.length || form.data.step_rows" class="flex flex-col gap-4 rounded-lg bg-white p-4 shadow-sm">
						<p class="text-base font-semibold text-gray-900">{{ __("Your part before you approve") }}</p>
						<template v-for="f in form.data.step_fields" :key="f.fieldname">
							<FormField v-if="f.query" v-bind="fieldProps({ ...f, type: 'select' })" :documentList="pickers[f.fieldname] || []" v-model="step[f.fieldname]" />
							<FormField v-else-if="f.type !== 'attach'" v-bind="fieldProps(f)" v-model="step[f.fieldname]" />
						</template>
						<template v-if="form.data.step_rows">
							<div v-for="r in form.data.step_rows.rows" :key="r.name" class="flex flex-col gap-2 border-t pt-3">
								<p class="text-sm text-gray-900">{{ r.title }}<span v-if="r.amount" class="text-gray-500"> · {{ __("claimed {0}", [r.amount]) }}</span></p>
								<FormField v-for="c in form.data.step_rows.fields" :key="c.fieldname" v-bind="fieldProps(c)" v-model="rowValues[r.name][c.fieldname]" />
							</div>
						</template>
					</div>
				</template>
			</div>

			<div v-if="form.data" class="fixed bottom-0 left-0 z-40 w-full border-t bg-white px-4 pt-3 pb-4 standalone:pb-safe-bottom sm:w-96">
				<button type="button" class="w-full rounded-lg bg-gray-900 px-4 py-3 text-sm font-medium text-white disabled:opacity-50" :disabled="save.loading" @click="submit">
					{{ save.loading ? __("Saving...") : __("Save changes") }}
				</button>
			</div>
		</template>
	</BaseLayout>
</template>

<script setup>
// The approver whose turn it is corrects a request's fields (arown_lms.api.requests get_edit_form /
// save_approver_edit - the same calls as the Admin Portal's "Edit details").
import { createResource, toast } from "frappe-ui"
import { computed, inject, reactive, ref } from "vue"
import { useRouter } from "vue-router"

import BaseLayout from "@/components/BaseLayout.vue"
import FormField from "@/components/FormField.vue"

const props = defineProps({
	doctype: { type: String, required: true },
	id: { type: String, required: true },
})
const __ = inject("$translate")
const router = useRouter()

const values = reactive({})
const step = reactive({})
const rowValues = reactive({})
const pickers = reactive({})
const error = ref("")
const message = (e) => (e.messages?.join("\n") || e.message || "").replace(/<[^>]+>/g, "")

const form = createResource({
	url: "arown_lms.api.requests.get_edit_form",
	params: { doctype: props.doctype, name: props.id },
	auto: true,
	onSuccess(data) {
		Object.assign(values, JSON.parse(JSON.stringify(data.doc)))
		for (const f of data.step_fields) {
			step[f.fieldname] = f.value
			if (f.query) loadPicker(f)
		}
		for (const r of data.step_rows?.rows || []) {
			rowValues[r.name] = Object.fromEntries(data.step_rows.fields.map((c) => [c.fieldname, r[c.fieldname]]))
		}
	},
	onError: (e) => (error.value = message(e)),
})
const fields = computed(() => (form.data?.sections || []).flatMap((s) => s.fields))

function loadPicker(f) {
	createResource({
		url: f.query,
		params: { doctype: "User", txt: "", searchfield: "name", start: 0, page_len: 100, filters: {} },
		auto: true,
		onSuccess: (rows) => (pickers[f.fieldname] = rows.map(([value, label]) => ({ value, label: label || value }))),
	})
}

const TYPES = {
	data: "Data", textarea: "Small Text", select: "Select", link: "Link", date: "Date", datetime: "Datetime",
	time: "Time", check: "Check", currency: "Currency", int: "Int", float: "Float", phone: "Data",
}
function fieldProps(f) {
	return {
		fieldtype: TYPES[f.type] || "Data",
		label: f.label,
		fieldname: f.fieldname,
		options: f.type === "link" ? f.doctype : f.type === "select" ? f.options?.join("\n") : undefined,
		reqd: f.required ? 1 : 0,
	}
}

const save = createResource({
	url: "arown_lms.api.requests.save_approver_edit",
	onSuccess() {
		toast({ title: __("Saved"), text: __("Now approve or reject the request"), icon: "check-circle", position: "bottom-center" })
		router.back()
	},
	onError: (e) => (error.value = message(e)),
})
function submit() {
	error.value = ""
	const rows = form.data.step_rows ? Object.entries(rowValues).map(([name, v]) => ({ name, ...v })) : undefined
	save.submit({ doctype: props.doctype, name: props.id, values, step_values: step, rows })
}
</script>
