<template>
	<BaseLayout :pageTitle="__('Personal Details')">
		<template #body>
			<div class="flex flex-col gap-4 p-4 pb-32">
				<!-- Header -->
				<div class="flex items-center gap-2">
					<button type="button" class="flex h-9 w-9 items-center justify-center rounded-full" @click="back">
						<span class="text-3xl leading-none">‹</span>
					</button>
					<div class="flex flex-col">
						<h1 class="text-xl font-semibold">{{ __("Update Personal Details") }}</h1>
						<span v-if="info" class="text-sm text-gray-500">
							{{ info.employee_name }} · {{ info.employee }}
						</span>
					</div>
				</div>

				<div v-if="loading" class="py-10 text-center text-sm text-gray-500">{{ __("Loading...") }}</div>
				<div v-if="error" class="whitespace-pre-line rounded-lg bg-red-50 p-3 text-sm text-red-600">{{ error }}</div>

				<template v-if="info && form">
					<p class="text-sm text-gray-600">
						{{
							__(
								"Keep your personal, contact, address, emergency contact, bank, education and document details up to date. Fields marked * are mandatory. Your job details, approvers and salary are set by HR."
							)
						}}
					</p>

					<!-- mandatory fields still empty (live, as the employee fills them) -->
					<div
						v-if="stillToFill.length"
						class="rounded-lg border border-yellow-300 bg-yellow-50 p-3 text-sm text-gray-800"
					>
						<span class="font-medium">{{ __("Still to fill") }}:</span> {{ stillToFill.join(", ") }}
					</div>
					<div
						v-else
						class="rounded-lg border border-green-300 bg-green-50 p-3 text-sm text-green-800"
					>
						{{ __("All your mandatory details are filled.") }}
					</div>

					<!-- job details: read-only, HR fills them -->
					<div class="flex flex-col gap-3 rounded-lg bg-white p-4 shadow-sm">
						<div class="flex flex-col">
							<span class="text-base font-semibold text-gray-900">{{ __("Job Details") }}</span>
							<span class="text-xs text-gray-500">{{ __("Set by HR - ask HR to change these") }}</span>
						</div>
						<div
							v-for="item in info.hr_fields"
							:key="item.fieldname"
							class="flex items-start justify-between gap-3 text-sm"
						>
							<span class="text-gray-600" :class="item.reqd ? `after:content-['_*'] after:text-red-600` : ''">
								{{ item.label }}
							</span>
							<span v-if="item.value" class="text-right font-medium text-gray-900">{{ item.value }}</span>
							<span v-else class="text-right text-orange-600">{{ __("HR to fill") }}</span>
						</div>
					</div>

					<div
						v-for="section in info.sections"
						:key="section.label || section.fields[0].fieldname"
						class="flex flex-col gap-4 rounded-lg bg-white p-4 shadow-sm"
					>
						<div v-if="section.label" class="text-base font-semibold text-gray-900">{{ section.label }}</div>

						<template v-for="field in section.fields" :key="field.fieldname">
							<!-- document upload -->
							<div v-if="isAttach(field)" class="flex flex-col gap-1.5">
								<span class="text-sm text-gray-700" :class="reqdClass(field)">{{ field.label }}</span>
								<AttachInput
									:value="form[field.fieldname]"
									:busy="uploading === field.fieldname"
									@pick="(file) => upload(file, (url) => (form[field.fieldname] = url), field.fieldname)"
									@clear="form[field.fieldname] = ''"
								/>
							</div>

							<!-- table: education, work history, documents -->
							<div v-else-if="field.fieldtype === 'Table'" class="flex flex-col gap-3">
								<span class="text-sm font-medium text-gray-700" :class="reqdClass(field)">
									{{ field.label }}
								</span>
								<div
									v-for="(row, index) in form[field.fieldname]"
									:key="row.name || row._key"
									class="flex flex-col gap-3 rounded-lg border border-gray-200 p-3"
								>
									<div class="flex items-center justify-between">
										<span class="text-sm font-medium text-gray-600">#{{ index + 1 }}</span>
										<button
											type="button"
											class="text-sm font-medium text-red-600"
											@click="form[field.fieldname].splice(index, 1)"
										>
											{{ __("Remove") }}
										</button>
									</div>
									<template v-for="column in field.columns" :key="column.fieldname">
										<div v-if="isAttach(column)" class="flex flex-col gap-1.5">
											<span class="text-sm text-gray-700">{{ column.label }}</span>
											<AttachInput
												:value="row[column.fieldname]"
												:busy="uploading === `${field.fieldname}.${index}.${column.fieldname}`"
												@pick="
													(file) =>
														upload(
															file,
															(url) => (row[column.fieldname] = url),
															`${field.fieldname}.${index}.${column.fieldname}`
														)
												"
												@clear="row[column.fieldname] = ''"
											/>
										</div>
										<FormField
											v-else
											v-bind="fieldProps(column)"
											v-model="row[column.fieldname]"
										/>
									</template>
								</div>
								<button
									type="button"
									class="rounded-lg border border-dashed border-gray-400 px-3 py-2 text-sm font-medium text-gray-700"
									@click="addRow(field.fieldname)"
								>
									+ {{ __("Add {0}", [field.label]) }}
								</button>
							</div>

							<FormField v-else v-bind="fieldProps(field)" v-model="form[field.fieldname]" />
						</template>
					</div>
				</template>
			</div>

			<!-- Save bar -->
			<div
				v-if="info && form"
				class="fixed bottom-0 left-0 z-40 w-full border-t bg-white px-4 pt-3 pb-4 drop-shadow-xl standalone:pb-safe-bottom sm:w-96"
			>
				<Button
					class="w-full rounded py-5 text-base"
					variant="solid"
					:loading="saving"
					:disabled="!dirty || !!uploading"
					@click="save"
				>
					{{ dirty ? __("Save Details") : __("No changes") }}
				</Button>
			</div>
		</template>
	</BaseLayout>
</template>

<script setup>
// Quick Links > Update Personal Details (6 Dec 2026, user: every employee - also of another company - updates their
// own personal details from the app; saved straight into the HRMS Employee). Server: arown_lms.api.my_details.
import { Button, toast } from "frappe-ui"
import { computed, defineComponent, h, inject, onMounted, ref } from "vue"
import { useRouter } from "vue-router"

import BaseLayout from "@/components/BaseLayout.vue"
import FormField from "@/components/FormField.vue"

import { fileLink, getMyDetails, saveMyDetails, uploadMyFile } from "./api"

const __ = inject("$translate")
const router = useRouter()

const info = ref(null)
const form = ref(null)
const original = ref("")
const loading = ref(false)
const saving = ref(false)
const uploading = ref("")
const error = ref("")

let keySeq = 0

const dirty = computed(() => form.value && JSON.stringify(form.value) !== original.value)

function reqdClass(field) {
	return field.reqd ? "after:content-['_*'] after:text-red-600" : ""
}

const isBlank = (v) => v === null || v === undefined || (typeof v === "string" && !v.trim()) || (Array.isArray(v) && !v.length)

// mandatory fields of this employee still empty in the form (server decides which are mandatory)
const stillToFill = computed(() => {
	if (!info.value || !form.value) return []
	const out = []
	for (const section of info.value.sections) {
		for (const field of section.fields) {
			if (field.reqd && isBlank(form.value[field.fieldname])) out.push(field.label)
		}
	}
	return out
})

function isAttach(field) {
	return ["Attach", "Attach Image"].includes(field.fieldtype)
}

function fieldProps(field) {
	const props = {
		fieldtype: field.fieldtype,
		fieldname: field.fieldname,
		label: field.label,
		options: field.options,
		reqd: field.reqd,
	}
	// Link fields come with their choices (small masters) - shown as a list, no link search
	if (field.fieldtype === "Link") {
		if (field.choices) props.documentList = field.choices.map((c) => ({ label: c, value: c }))
		else props.fieldtype = "Data"
	}
	if (["Small Text", "Text", "Long Text", "Text Editor", "Data", "Select", "Link", "Date", "Int", "Float", "Currency", "Check"].indexOf(field.fieldtype) === -1) {
		props.fieldtype = "Data"
	}
	return props
}

function setData(data) {
	info.value = data
	const values = JSON.parse(JSON.stringify(data.values || {}))
	for (const section of data.sections) {
		for (const field of section.fields) {
			if (field.fieldtype === "Table") values[field.fieldname] = values[field.fieldname] || []
			else if (values[field.fieldname] === null || values[field.fieldname] === undefined) values[field.fieldname] = ""
		}
	}
	form.value = values
	// FormField fills empty values on mount: take the snapshot after that
	setTimeout(() => (original.value = JSON.stringify(form.value)), 0)
}

async function load() {
	loading.value = true
	error.value = ""
	try {
		setData(await getMyDetails())
	} catch (e) {
		error.value = e.message
	} finally {
		loading.value = false
	}
}

function addRow(fieldname) {
	form.value[fieldname].push({ _key: `new-${++keySeq}` })
}

async function upload(file, apply, key) {
	if (!file) return
	uploading.value = key
	error.value = ""
	try {
		const result = await uploadMyFile(file)
		apply(result.file_url)
	} catch (e) {
		error.value = e.message
	} finally {
		uploading.value = ""
	}
}

async function save() {
	saving.value = true
	error.value = ""
	try {
		const data = { ...form.value, modified: info.value.modified }
		for (const section of info.value.sections) {
			for (const field of section.fields) {
				if (field.fieldtype === "Table") {
					data[field.fieldname] = (data[field.fieldname] || []).map(({ _key, ...row }) => row)
				}
			}
		}
		setData(await saveMyDetails(data))
		toast({
			title: __("Success"),
			text: __("Your details have been updated"),
			icon: "check-circle",
			position: "bottom-center",
			iconClasses: "text-green-500",
		})
	} catch (e) {
		error.value = e.message
		window.scrollTo({ top: 0, behavior: "smooth" })
	} finally {
		saving.value = false
	}
}

function back() {
	if (dirty.value && !window.confirm(__("Leave without saving your changes?"))) return
	router.back()
}

// one document field: file name (opens it), Upload / Replace, Remove
const AttachInput = defineComponent({
	props: { value: String, busy: Boolean },
	emits: ["pick", "clear"],
	setup(props, { emit }) {
		const input = ref(null)
		const name = () => decodeURIComponent((props.value || "").split("/").pop() || "")
		return () =>
			h("div", { class: "flex flex-wrap items-center gap-2" }, [
				props.value
					? h(
							"a",
							{
								href: fileLink(props.value),
								target: "_blank",
								class: "max-w-full truncate text-sm text-blue-600 underline",
							},
							name()
					  )
					: h("span", { class: "text-sm text-gray-400" }, __("No file")),
				h("input", {
					ref: input,
					type: "file",
					class: "hidden",
					onChange: (event) => {
						const file = event.target.files?.[0]
						event.target.value = ""
						if (file) emit("pick", file)
					},
				}),
				h(
					"button",
					{
						type: "button",
						disabled: props.busy,
						class: "rounded-lg border border-gray-300 px-3 py-1.5 text-sm font-medium text-gray-800",
						onClick: () => input.value?.click(),
					},
					props.busy ? __("Uploading...") : props.value ? __("Replace") : __("Upload")
				),
				props.value
					? h(
							"button",
							{ type: "button", class: "text-sm font-medium text-red-600", onClick: () => emit("clear") },
							__("Remove")
					  )
					: null,
			])
	},
})

onMounted(load)
</script>
