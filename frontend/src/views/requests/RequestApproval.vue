<template>
	<BaseLayout>
		<template #body>
			<div class="flex flex-col gap-4 p-4 pb-32">
				<div class="flex items-center gap-2">
					<button type="button" class="flex h-9 w-9 items-center justify-center rounded-full" @click="router.back()">
						<span class="text-3xl leading-none">‹</span>
					</button>
					<div class="flex min-w-0 flex-col">
						<h1 class="truncate text-xl font-semibold">{{ title || __(doctype) }}</h1>
						<span v-if="doc" class="text-sm text-gray-500">{{ doc.name }}</span>
					</div>
				</div>

				<div v-if="loading && !doc" class="py-10 text-center text-sm text-gray-500">{{ __("Loading...") }}</div>
				<div v-if="error" class="whitespace-pre-line rounded-lg bg-red-50 p-3 text-sm text-red-600">{{ error }}</div>

				<template v-if="doc">
					<!-- who, status -->
					<div class="flex items-start justify-between gap-3 rounded-lg bg-white p-4 shadow-sm">
						<div class="min-w-0">
							<p class="font-medium text-gray-900">{{ doc.employee_name || doc.raised_by || doc.employee || "" }}</p>
							<p class="text-xs text-gray-500">{{ __("Raised {0}", [doc.created]) }}</p>
						</div>
						<span class="shrink-0 rounded-full px-3 py-1 text-xs font-medium" :class="statusClass">{{ __(doc.status) }}</span>
					</div>

					<!-- the request as the form shows it -->
					<div
						v-for="(section, i) in doc.sections"
						:key="section.label || i"
						class="flex flex-col gap-3 rounded-lg bg-white p-4 shadow-sm"
					>
						<p v-if="section.label" class="text-base font-semibold text-gray-900">{{ section.label }}</p>
						<div v-for="f in section.fields" :key="f.label" class="flex flex-col gap-0.5 text-sm">
							<span class="text-gray-500">{{ f.label }}</span>
							<span class="whitespace-pre-line text-gray-900">{{ f.type === "attach" ? fileName(f.value) : f.value }}</span>
						</div>
						<div v-for="t in section.tables" :key="t.label" class="flex flex-col gap-2">
							<p class="text-sm font-medium text-gray-700">{{ t.label }}</p>
							<p v-if="!t.rows.length && t.empty" class="text-sm text-gray-500">{{ t.empty }}</p>
							<!-- one card per row: phones have no room for a wide table -->
							<div v-for="(row, r) in t.rows" :key="r" class="rounded-lg border border-gray-200 p-3 text-sm">
								<div v-for="c in t.columns" v-show="row[c.key]" :key="c.key" class="flex justify-between gap-3">
									<span class="text-gray-500">{{ c.label }}</span>
									<span class="text-right text-gray-900">{{ c.type === "attach" ? fileName(row[c.key]) : row[c.key] }}</span>
								</div>
							</div>
						</div>
					</div>

					<!-- approvers -->
					<div v-if="doc.chain?.length" class="flex flex-col gap-2 rounded-lg bg-white p-4 shadow-sm">
						<p class="text-base font-semibold text-gray-900">{{ __("Approvers") }}</p>
						<div v-for="a in doc.chain" :key="a.label" class="flex items-start justify-between gap-3 text-sm">
							<div class="min-w-0">
								<p class="text-gray-900">{{ a.label }} · {{ a.name || __("Not set") }}</p>
								<p v-if="a.department" class="text-xs text-gray-500">{{ a.department }}</p>
							</div>
							<span class="shrink-0 text-xs" :class="chainClass(a.state)">{{ chainLabel(a.state) }}</span>
						</div>
					</div>

					<!-- history -->
					<div v-if="doc.history?.length" class="flex flex-col gap-2 rounded-lg bg-white p-4 shadow-sm">
						<p class="text-base font-semibold text-gray-900">{{ __("History") }}</p>
						<div v-for="(h, i) in doc.history" :key="i" class="text-sm">
							<p class="text-gray-900">{{ h.level }} · {{ h.action }} · {{ h.by }}</p>
							<p class="text-xs text-gray-500">{{ h.date }}</p>
							<p v-if="h.remarks" class="whitespace-pre-line text-gray-700">"{{ h.remarks }}"</p>
						</div>
					</div>

					<button
						v-if="doc.can_edit"
						type="button"
						class="rounded-lg border border-gray-300 bg-white px-4 py-3 text-sm font-medium text-gray-900"
						@click="router.push({ name: 'RequestEditView', params: { doctype: props.doctype, id: props.id } })"
					>
						{{ __("Edit details") }}
					</button>

					<!-- a step that needs input (asset team picking units, HR booking ...) is done in the Admin Portal -->
					<div v-if="needsPortal" class="rounded-lg border border-yellow-300 bg-yellow-50 p-3 text-sm text-gray-800">
						{{ __("This step needs details only the Admin Portal has. Open it there: My Workspace > Requests.") }}
					</div>
				</template>
			</div>

			<!-- Approve / Reject: the approver changes nothing else -->
			<div
				v-if="doc && actions.length && !needsPortal"
				class="fixed bottom-0 left-0 z-40 flex w-full flex-col gap-2 border-t bg-white px-4 pt-3 pb-4 drop-shadow-xl standalone:pb-safe-bottom sm:w-96"
			>
				<textarea
					v-if="doc.remarks_field"
					v-model="remarks"
					rows="2"
					class="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
					:placeholder="confirming ? __('Reason for {0}', [__(confirming)]) : __('Remarks (optional)')"
				></textarea>
				<p v-if="confirming" class="text-xs text-red-600">{{ __("Tap {0} again to confirm", [__(confirming)]) }}</p>
				<div class="flex gap-2">
					<button
						v-for="a in actions"
						:key="a.action"
						type="button"
						class="flex-1 rounded-lg px-4 py-3 text-sm font-medium disabled:opacity-50"
						:class="a.danger ? 'border border-red-300 bg-red-50 text-red-700' : 'bg-gray-900 text-white'"
						:disabled="!!acting"
						@click="act(a)"
					>
						{{ acting === a.action ? __("Saving...") : __(a.action) }}
					</button>
				</div>
			</div>
		</template>
	</BaseLayout>
</template>

<script setup>
// A request opened from a notification that has no screen of its own in the app (6 Dec 2026, user: "the approver should
// see it in the notification and be able to approve - only approve or reject, no other edit"): Purchase Requests
// (Material Request), Asset Requests. The same calls as the Admin Portal's Requests dialog (arown_lms.api.requests
// get_request / apply_action): the whole request read-only, approvers, history and the workflow buttons the user has.
import { toast } from "frappe-ui"
import { computed, inject, onMounted, ref, watch } from "vue"
import { useRouter } from "vue-router"

import BaseLayout from "@/components/BaseLayout.vue"

const props = defineProps({
	doctype: { type: String, required: true },
	id: { type: String, required: true },
	title: String,
})
const __ = inject("$translate")
const router = useRouter()

const BASE = "/api/method/arown_lms.api.requests."
const doc = ref(null)
const loading = ref(false)
const error = ref("")
const remarks = ref("")
const acting = ref("")
const confirming = ref("")

function csrf() {
	return window.frappe?.csrf_token || window.csrf_token || "fetch"
}
async function parse(response) {
	const result = await response.json().catch(() => ({}))
	if (!response.ok) {
		let text = ""
		try {
			text = JSON.parse(result._server_messages || "[]").map((m) => JSON.parse(m).message).join("\n")
		} catch (e) {
			/* fall through */
		}
		throw new Error((text || result.exception || response.statusText || "Something went wrong").replace(/<[^>]+>/g, ""))
	}
	return result.message
}

async function load() {
	loading.value = true
	error.value = ""
	try {
		const query = new URLSearchParams({ doctype: props.doctype, name: props.id })
		doc.value = await parse(await fetch(`${BASE}get_request?${query}`, { headers: { Accept: "application/json" } }))
	} catch (e) {
		error.value = e.message
	} finally {
		loading.value = false
	}
}

// the employee's own Submit / Withdraw stay in the portal; here only the approver's buttons
const actions = computed(() => (doc.value?.actions || []).filter((a) => !["Submit", "Withdraw"].includes(a.action)))
const needsPortal = computed(
	() => !!doc.value && actions.value.length > 0 && (doc.value.step_fields?.length || doc.value.step_rows || doc.value.step_assets)
)

async function act(a) {
	if (a.danger && confirming.value !== a.action) {
		confirming.value = a.action
		return
	}
	if (a.danger && doc.value.remarks_field && !remarks.value.trim()) {
		error.value = __("Enter the reason")
		return
	}
	acting.value = a.action
	error.value = ""
	try {
		doc.value = await parse(
			await fetch(`${BASE}apply_action`, {
				method: "POST",
				headers: { "Content-Type": "application/json", Accept: "application/json", "X-Frappe-CSRF-Token": csrf() },
				body: JSON.stringify({ doctype: props.doctype, name: props.id, action: a.action, remarks: remarks.value }),
			})
		)
		remarks.value = ""
		confirming.value = ""
		toast({
			title: __("Done"),
			text: __("{0}: {1}", [__(a.action), doc.value.status]),
			icon: "check-circle",
			position: "bottom-center",
			iconClasses: "text-green-500",
		})
	} catch (e) {
		error.value = e.message
		window.scrollTo({ top: 0, behavior: "smooth" })
	} finally {
		acting.value = ""
	}
}

const statusClass = computed(() => {
	const s = doc.value?.status || ""
	if (/Approved|Submitted|Issued|Completed/.test(s)) return "bg-green-100 text-green-800"
	if (/Reject|Cancel/.test(s)) return "bg-red-100 text-red-700"
	return "bg-yellow-100 text-yellow-800"
})
const CHAIN = { done: "Approved", waiting: "Waiting", upcoming: "Next", skipped: "Not set", stopped: "Stopped" }
const chainLabel = (state) => __(CHAIN[state] || state)
const chainClass = (state) =>
	state === "done" ? "text-green-700" : state === "waiting" ? "font-medium text-yellow-700" : "text-gray-500"
const fileName = (url) => decodeURIComponent((url || "").split("/").pop() || "")

watch(() => props.id, load)
onMounted(load)
</script>
