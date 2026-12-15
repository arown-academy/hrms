<template>
	<BaseLayout>
		<template #body>
			<div class="flex flex-col gap-4 p-4 pb-24">
				<div class="flex items-center gap-2">
					<button type="button" class="flex h-9 w-9 items-center justify-center rounded-full" @click="back">
						<span class="text-3xl leading-none">‹</span>
					</button>
					<h1 class="truncate text-xl font-semibold">{{ t?.ticket || __("Ticket") }}</h1>
				</div>

				<div v-if="error" class="rounded-lg bg-red-50 p-3 text-sm text-red-600">{{ error }}</div>
				<div v-if="loading && !t" class="rounded-lg bg-white p-6 text-center text-sm text-gray-500 shadow-sm">
					{{ __("Loading...") }}
				</div>

				<template v-if="t">
					<!-- summary (left strip = status colour) -->
					<div
						class="flex flex-col gap-3 rounded-lg border-l-4 bg-white p-4 shadow-sm"
						:class="t.feedback_only ? 'border-yellow-400' : STATUS_BORDER[t.status] || 'border-gray-300'"
					>
						<p v-if="t.feedback_rating" class="text-2xl leading-none text-yellow-500">
							{{ "★".repeat(t.feedback_rating) }}<span class="text-gray-300">{{ "★".repeat(5 - t.feedback_rating) }}</span>
						</p>
						<div class="flex items-start justify-between gap-3">
							<div class="min-w-0">
								<p class="text-base font-semibold">{{ t.subject }}</p>
								<p class="mt-0.5 text-xs text-gray-500">{{ t.ticket_type }} · {{ t.category }} · {{ t.created }}</p>
							</div>
							<span v-if="t.feedback_only" class="shrink-0 rounded-full bg-yellow-100 px-2 py-1 text-xs text-yellow-800">
								{{ __("Sent") }}
							</span>
							<span v-else class="shrink-0 rounded-full px-2 py-1 text-xs" :class="STATUS_CLASS[t.status] || 'bg-gray-100'">
								{{ __(t.status) }}
							</span>
						</div>
						<div class="flex flex-wrap gap-2 text-xs">
							<span v-if="t.priority && !t.feedback_only" class="rounded px-2 py-0.5 font-medium" :class="PRIORITY_CLASS[t.priority]">
								{{ __("{0} priority", [__(t.priority)]) }}
							</span>
							<span v-if="t.escalation_level" class="rounded bg-red-50 px-2 py-0.5 text-red-700">
								{{ __("Escalated L{0}", [t.escalation_level]) }}
							</span>
							<span v-if="t.sla_text" class="rounded bg-gray-100 px-2 py-0.5 text-gray-700">{{ t.sla_text }}</span>
						</div>
						<dl class="grid grid-cols-3 gap-x-2 gap-y-1 text-sm">
							<template v-if="!t.is_requester">
								<dt class="text-gray-500">{{ __("From") }}</dt>
								<dd class="col-span-2">{{ t.requester_name }} <span class="text-gray-400">({{ t.requester_type }})</span></dd>
							</template>
							<template v-if="t.against_user_name || t.against_department">
								<dt class="text-gray-500">{{ __("Against") }}</dt>
								<dd class="col-span-2">
									{{ [t.against_user_name, t.against_department && __("{0} (department)", [t.against_department])].filter(Boolean).join(", ") }}
								</dd>
							</template>
							<template v-if="t.report_to?.length">
								<dt class="text-gray-500">{{ __("Report To") }}</dt>
								<dd class="col-span-2">{{ t.report_to.map((p) => p.name).join(", ") }}</dd>
							</template>
							<dt class="text-gray-500">{{ t.feedback_only ? __("Sent to") : __("Handled by") }}</dt>
							<dd class="col-span-2">{{ t.assignee_name || t.department || "-" }}</dd>
						</dl>
						<p class="whitespace-pre-line text-sm text-gray-700">{{ t.description }}</p>
						<div v-if="t.attachments?.length" class="flex flex-col gap-1">
							<a
								v-for="f in t.attachments"
								:key="f.file"
								:href="f.file_url"
								target="_blank"
								rel="noopener noreferrer"
								class="text-sm text-blue-600"
							>
								📎 {{ f.file_name }}
							</a>
						</div>
					</div>

					<!-- asset complaint -->
					<div v-if="t.asset" class="flex flex-col gap-2 rounded-lg bg-blue-50 p-4">
						<div class="flex items-start justify-between gap-2">
							<div>
								<p class="text-xs font-medium text-blue-800">{{ __("Asset") }}</p>
								<p class="text-sm font-semibold text-blue-950">{{ t.asset.asset_name }} · {{ t.asset.name }}</p>
								<p class="text-xs text-blue-900">
									{{ [t.asset.asset_category, t.asset.model, t.asset.serial_number && __("S/N {0}", [t.asset.serial_number])].filter(Boolean).join(" · ") }}
								</p>
								<p v-if="t.asset.issue_date" class="text-xs text-blue-900">{{ __("Issued on {0}", [t.asset.issue_date]) }}</p>
								<!-- warranty of the unit (from its Goods Received) -->
								<p
									v-if="t.asset.warranty"
									class="mt-1 text-xs font-semibold"
									:class="t.asset.under_warranty === true ? 'text-green-700' : t.asset.under_warranty === false ? 'text-red-700' : 'text-gray-600'"
								>
									{{ t.asset.warranty }}
								</p>
							</div>
							<span class="shrink-0 rounded-full bg-white px-2 py-1 text-xs">{{ __(t.asset.status) }}</span>
						</div>
						<p v-if="t.asset.repair" class="text-xs text-blue-900">
							{{ __("Repair {0}: {1}", [t.asset.repair.name, __(t.asset.repair.repair_status)]) }}
							<template v-if="t.asset.repair.failure_date"> · {{ __("sent {0}", [t.asset.repair.failure_date]) }}</template>
							<template v-if="t.asset.repair.completion_date"> · {{ __("done {0}", [t.asset.repair.completion_date]) }}</template>
						</p>
						<!-- maintenance history of the unit (8 Dec 2026) -->
						<p v-if="t.asset.maintenance_history && t.asset.maintenance_history.count" class="text-xs text-blue-900">
							{{ __("Repaired {0} time(s) before", [t.asset.maintenance_history.count]) }}
							<template v-if="t.asset.maintenance_history.cost"> · {{ __("{0} spent", [t.asset.maintenance_history.cost]) }}</template>
						</p>
						<div v-if="t.can_send_for_repair || t.can_finish_repair" class="flex gap-2">
							<button
								v-if="t.can_send_for_repair"
								type="button"
								class="flex-1 rounded-lg bg-blue-600 py-2 text-sm font-medium text-white disabled:opacity-50"
								:disabled="busy"
								@click="ask('send_for_repair', 'note', __('What is wrong / where is it sent? The employee will see this.'))"
							>
								{{ __("Send for Repair") }}
							</button>
							<button
								v-if="t.can_finish_repair"
								type="button"
								class="flex-1 rounded-lg bg-green-600 py-2 text-sm font-medium text-white disabled:opacity-50"
								:disabled="busy"
								@click="askRepairDone"
							>
								{{ __("Repair Done") }}
							</button>
						</div>
					</div>

					<!-- outcome -->
					<div v-if="t.resolution_note && ['Resolved', 'Closed'].includes(t.status)" class="rounded-lg bg-green-50 p-4">
						<p class="text-xs font-medium text-green-800">{{ __("Solution") }}</p>
						<p class="mt-1 whitespace-pre-line text-sm text-green-900">{{ t.resolution_note }}</p>
					</div>
					<div v-if="t.reject_reason && t.status === 'Rejected'" class="rounded-lg bg-red-50 p-4">
						<p class="text-xs font-medium text-red-800">{{ __("Not accepted") }}</p>
						<p class="mt-1 whitespace-pre-line text-sm text-red-900">{{ t.reject_reason }}</p>
					</div>

					<!-- requester: solved / not solved -->
					<div v-if="t.can_close || t.can_reopen" class="flex flex-col gap-2 rounded-lg bg-white p-4 shadow-sm">
						<p class="text-sm font-medium">
							{{ t.status === "Resolved" ? __("Did this solve your problem?") : __("Still not solved?") }}
						</p>
						<div class="flex gap-2">
							<button
								v-if="t.can_close"
								type="button"
								class="flex-1 rounded-lg bg-green-600 py-2 text-sm font-medium text-white disabled:opacity-50"
								:disabled="busy"
								@click="act('close_ticket')"
							>
								✔ {{ __("Solved") }}
							</button>
							<button
								v-if="t.can_reopen"
								type="button"
								class="flex-1 rounded-lg bg-red-600 py-2 text-sm font-medium text-white disabled:opacity-50"
								:disabled="busy"
								@click="ask('reopen_ticket', 'reason', __('Why is it not solved? It will be escalated to a senior person.'))"
							>
								✘ {{ __("Not solved") }}
							</button>
						</div>
					</div>

					<!-- requester: rating -->
					<div v-if="t.can_rate && !t.rating" class="flex flex-col gap-2 rounded-lg bg-white p-4 shadow-sm">
						<p class="text-sm font-medium">{{ __("Rate the support") }}</p>
						<div class="flex gap-2 text-3xl">
							<button v-for="n in 5" :key="n" type="button" :disabled="busy" @click="act('rate_ticket', { rating: n })">
								<span :class="n <= hoverRating ? 'text-yellow-500' : 'text-gray-300'" @mouseenter="hoverRating = n" @mouseleave="hoverRating = 0">★</span>
							</button>
						</div>
					</div>
					<p v-else-if="t.rating" class="text-sm text-gray-500">{{ __("Your rating") }}: {{ "★".repeat(t.rating) }}</p>

					<!-- handler actions -->
					<div v-if="t.can_start || t.can_resolve || canReassign || t.can_share || (t.can_reject && !['Rejected', 'Closed'].includes(t.status))" class="flex flex-wrap gap-2">
						<button
							v-if="t.can_start"
							type="button"
							class="flex-1 rounded-lg border border-gray-900 py-2 text-sm font-medium disabled:opacity-50"
							:disabled="busy"
							@click="act('start_ticket')"
						>
							{{ __("Start") }}
						</button>
						<button
							v-if="t.can_resolve && t.status !== 'Resolved'"
							type="button"
							class="flex-1 rounded-lg bg-green-600 py-2 text-sm font-medium text-white disabled:opacity-50"
							:disabled="busy"
							@click="ask('resolve_ticket', 'note', __('What was done to solve it? The requester will see this.'))"
						>
							{{ __("Resolve") }}
						</button>
						<button
							v-if="t.can_reject && t.is_requester === false && !['Rejected', 'Closed', 'Resolved'].includes(t.status)"
							type="button"
							class="flex-1 rounded-lg border border-red-600 py-2 text-sm font-medium text-red-600 disabled:opacity-50"
							:disabled="busy"
							@click="ask('reject_ticket', 'reason', __('Why is this not accepted?'))"
						>
							{{ __("Reject") }}
						</button>
						<button
							v-if="canReassign"
							type="button"
							class="w-full rounded-lg border border-blue-600 py-2 text-sm font-medium text-blue-700 disabled:opacity-50"
							:disabled="busy"
							@click="openReassign"
						>
							⇄ {{ __("Reassign") }}
						</button>
						<button
							v-if="t.can_share && OPEN_STATUSES.includes(t.status)"
							type="button"
							class="w-full rounded-lg border border-blue-600 py-2 text-sm font-medium text-blue-700 disabled:opacity-50"
							:disabled="busy"
							@click="openShare"
						>
							👥 {{ __("Share with support team") }}
						</button>
					</div>

					<!-- share: add several support people (14 Dec 2026) -->
					<div v-if="share" class="flex flex-col gap-2 rounded-lg bg-white p-4 shadow-sm">
						<p class="text-sm font-medium">{{ __("Share with support team") }}</p>
						<p class="text-xs text-gray-500">{{ __("Pick one or more people. They can work on this ticket like the assignee.") }}</p>
						<input v-model="share.q" type="text" class="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm" :placeholder="__('Search name or email')" />
						<div class="max-h-56 overflow-y-auto rounded-lg border border-gray-200 p-2">
							<label v-for="u in shareList" :key="u.user" class="flex items-center gap-2 py-1.5 text-sm">
								<input v-model="share.picked" type="checkbox" :value="u.user" />{{ u.name }} <span v-if="u.team" class="text-xs text-gray-400">({{ __('Support team') }})</span>
							</label>
							<p v-if="share.loading" class="text-xs text-gray-500">{{ __("Loading...") }}</p>
							<p v-else-if="!share.users.length" class="text-xs text-red-600">{{ __("No one left to share with.") }}</p>
						</div>
						<textarea v-model="share.note" rows="2" class="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm" :placeholder="__('Note (optional)')"></textarea>
						<div class="flex gap-2">
							<button type="button" class="flex-1 rounded-lg border border-gray-300 py-2 text-sm" @click="share = null">{{ __("Cancel") }}</button>
							<button type="button" class="flex-1 rounded-lg bg-gray-900 py-2 text-sm font-medium text-white disabled:opacity-50" :disabled="busy || !share.picked.length" @click="saveShare">
								{{ __("Share") }}
							</button>
						</div>
					</div>

					<!-- reassign: hand the ticket to someone else of the team -->
					<div v-if="reassign" class="flex flex-col gap-2 rounded-lg bg-white p-4 shadow-sm">
						<p class="text-sm font-medium">{{ __("Reassign to") }}</p>
						<select v-model="reassign.user" class="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm">
							<option value="">{{ reassign.loading ? __("Loading...") : __("Select a person") }}</option>
							<option v-for="u in reassign.users" :key="u.user" :value="u.user">{{ u.name }}</option>
						</select>
						<p v-if="!reassign.loading && !reassign.users.length" class="text-xs text-red-600">
							{{ __("No one else in this team can take it.") }}
						</p>
						<textarea
							v-model="reassign.reason"
							rows="2"
							class="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
							:placeholder="__('Reason (optional)')"
						></textarea>
						<div class="flex gap-2">
							<button type="button" class="flex-1 rounded-lg border border-gray-300 py-2 text-sm" @click="reassign = null">
								{{ __("Cancel") }}
							</button>
							<button
								type="button"
								class="flex-1 rounded-lg bg-gray-900 py-2 text-sm font-medium text-white disabled:opacity-50"
								:disabled="busy || !reassign.user"
								@click="saveReassign"
							>
								{{ __("Reassign") }}
							</button>
						</div>
					</div>

					<!-- prompt (reason / solution) -->
					<div v-if="prompt" class="flex flex-col gap-2 rounded-lg bg-white p-4 shadow-sm">
						<p class="text-sm font-medium">{{ prompt.label }}</p>
						<textarea v-model="prompt.value" rows="3" class="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"></textarea>
						<template v-if="prompt.extra">
							<label class="text-xs text-gray-600">{{ __("Done by") }}
								<select v-model="prompt.extra.done_by" class="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm">
									<option value="In-house">{{ __("In-house") }}</option>
									<option value="Vendor">{{ __("Vendor") }}</option>
								</select>
							</label>
							<label v-if="prompt.extra.done_by === 'Vendor'" class="text-xs text-gray-600">{{ __("Vendor name") }}
								<input v-model="prompt.extra.vendor" type="text" class="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm" />
							</label>
							<label class="text-xs text-gray-600">{{ __("Maintenance charge") }}
								<input v-model="prompt.extra.repair_cost" type="number" min="0" inputmode="decimal" placeholder="0" class="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm" />
							</label>
							<label class="flex items-center gap-2 text-sm">
								<input v-model="prompt.extra.under_warranty" type="checkbox" />
								{{ __("Free under warranty / AMC") }}
							</label>
							<label class="text-xs text-gray-600">{{ __("Recover from the employee (misuse)") }}
								<input v-model="prompt.extra.charged_to_employee" type="number" min="0" inputmode="decimal" placeholder="0" class="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm" />
							</label>
						</template>
						<div class="flex gap-2">
							<button type="button" class="flex-1 rounded-lg border border-gray-300 py-2 text-sm" @click="prompt = null">
								{{ __("Cancel") }}
							</button>
							<button
								type="button"
								class="flex-1 rounded-lg bg-gray-900 py-2 text-sm font-medium text-white disabled:opacity-50"
								:disabled="busy || !prompt.value.trim()"
								@click="act(prompt.method, { [prompt.field]: prompt.value.trim(), ...(prompt.extra ? { details: { ...prompt.extra, under_warranty: prompt.extra.under_warranty ? 1 : 0 } } : {}) })"
							>
								{{ __("Send") }}
							</button>
						</div>
					</div>

					<!-- conversation (feedback too: the giver and the team; the team may write internal notes) -->
					<div class="flex flex-col gap-2">
						<h2 class="text-base font-semibold">{{ __("Conversation") }}</h2>
						<p v-if="!t.conversation.length" class="text-sm text-gray-500">{{ __("No messages yet.") }}</p>
						<div
							v-for="(m, i) in t.conversation"
							:key="i"
							class="max-w-[85%] rounded-lg p-3 text-sm"
							:class="[
								m.mine ? 'self-end bg-gray-900 text-white' : 'self-start bg-white shadow-sm',
								m.is_internal ? 'border border-dashed border-yellow-500' : '',
							]"
						>
							<p class="text-xs" :class="m.mine ? 'text-gray-300' : 'text-gray-500'">
								{{ m.by }}<template v-if="m.is_internal"> · {{ __("internal note") }}</template> · {{ m.posted_on }}
							</p>
							<p class="mt-1 whitespace-pre-line">{{ m.message }}</p>
							<a v-if="m.attachment_url" :href="m.attachment_url" target="_blank" rel="noopener noreferrer" class="mt-1 block underline">
								📎 {{ __("Attachment") }}
							</a>
						</div>
						<label v-if="canReply && t.can_internal_note" class="flex items-center gap-2 text-xs text-gray-600">
							<input v-model="internal" type="checkbox" />
							{{ __("Internal note (only the team sees it)") }}
						</label>
						<div v-if="canReply" class="flex gap-2">
							<textarea
								v-model="message"
								rows="2"
								class="flex-1 rounded-lg border border-gray-300 px-3 py-2 text-sm"
								:placeholder="__('Write a message')"
							></textarea>
							<button
								type="button"
								class="rounded-lg bg-gray-900 px-4 text-sm font-medium text-white disabled:opacity-50"
								:disabled="busy || !message.trim()"
								@click="sendMessage"
							>
								{{ __("Send") }}
							</button>
						</div>
					</div>

					<!-- timeline -->
					<details class="rounded-lg bg-white p-4 shadow-sm">
						<summary class="text-sm font-semibold">{{ __("History") }}</summary>
						<ol class="mt-3 flex flex-col gap-2 border-l border-gray-200 pl-3">
							<li v-for="(e, i) in t.timeline" :key="i" class="text-sm">
								<p class="font-medium">{{ e.event }}</p>
								<p v-if="e.detail" class="text-gray-600">{{ e.detail }}</p>
								<p class="text-xs text-gray-400">{{ e.by }} · {{ e.on }}</p>
							</li>
						</ol>
					</details>
				</template>
			</div>
		</template>
	</BaseLayout>
</template>

<script setup>
import { computed, inject, onMounted, ref, watch } from "vue"
import { useRouter } from "vue-router"

import BaseLayout from "@/components/BaseLayout.vue"
import { PRIORITY_CLASS, STATUS_BORDER, STATUS_CLASS, get, post } from "./api"

const __ = inject("$translate")
const router = useRouter()

const props = defineProps({ id: { type: String, required: true } })

const t = ref(null)
const loading = ref(false)
const busy = ref(false)
const error = ref("")
const message = ref("")
const prompt = ref(null)
const hoverRating = ref(0)
const internal = ref(false)

const canReply = computed(() => t.value && (t.value.can_reply || t.value.can_staff_reply))

const OPEN_STATUSES = ["Open", "Assigned", "In Progress", "Waiting on Requester"]
const canReassign = computed(() => t.value?.can_reassign && OPEN_STATUSES.includes(t.value.status))

const share = ref(null)
const shareList = computed(() => {
	const q = (share.value?.q || "").trim().toLowerCase()
	return (share.value?.users || []).filter((u) => !q || `${u.name} ${u.user}`.toLowerCase().includes(q))
})
async function openShare() {
	prompt.value = null
	reassign.value = null
	share.value = { users: [], q: "", picked: [], note: "", loading: true }
	try {
		share.value.users = await get("get_share_users", { ticket: props.id })
	} catch (e) {
		error.value = e.message
		share.value = null
	} finally {
		if (share.value) share.value.loading = false
	}
}
async function saveShare() {
	busy.value = true
	error.value = ""
	try {
		const result = await post("share_ticket", {
			ticket: props.id,
			users: JSON.stringify(share.value.picked),
			note: share.value.note.trim() || null,
		})
		share.value = null
		if (result) t.value = result
	} catch (e) {
		error.value = e.message
	} finally {
		busy.value = false
	}
}

const reassign = ref(null)
async function openReassign() {
	prompt.value = null
	share.value = null
	reassign.value = { users: [], user: "", reason: "", loading: true }
	try {
		reassign.value.users = await get("get_reassign_users", { ticket: props.id })
	} catch (e) {
		error.value = e.message
		reassign.value = null
	} finally {
		if (reassign.value) reassign.value.loading = false
	}
}
async function saveReassign() {
	busy.value = true
	error.value = ""
	try {
		const result = await post("reassign_ticket", {
			ticket: props.id,
			assignee: reassign.value.user,
			reason: reassign.value.reason.trim() || null,
		})
		reassign.value = null
		if (result) t.value = result
		else back() // handed away and no longer theirs to see
	} catch (e) {
		error.value = e.message
	} finally {
		busy.value = false
	}
}

async function load() {
	loading.value = true
	error.value = ""
	try {
		t.value = await get("get_ticket", { ticket: props.id })
	} catch (e) {
		error.value = e.message
	} finally {
		loading.value = false
	}
}

function ask(method, field, label, extra = null) {
	reassign.value = null
	share.value = null
	prompt.value = { method, field, label, value: "", extra }
}

// Repair Done (8 Dec 2026): the maintenance charge, kept in the asset's maintenance history (arown_lms)
function askRepairDone() {
	ask("finish_repair", "note", __("What was repaired? The asset goes back to the employee and the complaint is resolved."), {
		done_by: "In-house",
		vendor: "",
		repair_cost: "",
		under_warranty: t.value?.asset?.under_warranty === true,
		charged_to_employee: "",
	})
}

async function act(method, params = {}) {
	busy.value = true
	error.value = ""
	try {
		t.value = await post(method, { ticket: props.id, ...params })
		prompt.value = null
	} catch (e) {
		error.value = e.message
	} finally {
		busy.value = false
	}
}

async function sendMessage() {
	await act("reply_ticket", { message: message.value.trim(), internal: internal.value ? 1 : 0 })
	if (!error.value) {
		message.value = ""
		internal.value = false
	}
}

function back() {
	if (window.history.length > 1) router.back()
	else router.push({ name: "EmployeeComplaintDashboard" })
}

watch(() => props.id, load)
onMounted(load)
</script>
