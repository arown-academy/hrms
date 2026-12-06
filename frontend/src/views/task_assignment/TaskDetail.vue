<template>
	<BaseLayout>
		<template #body>
			<!--
				One Task Assignment (arown/task_assignment.py). Employee: Start -> Complete (file + remarks) = Under Review.
				Creator: Approve (= Completed) or Reopen (with the reason), until it is right. One conversation below.
			-->
			<div class="flex flex-col gap-4 p-4 pb-24">
				<div class="flex items-center gap-2">
					<button type="button" class="flex h-9 w-9 items-center justify-center rounded-full" @click="back">
						<span class="text-3xl leading-none">‹</span>
					</button>
					<h1 class="truncate text-xl font-semibold">{{ t?.name || __("Tasks") }}</h1>
				</div>

				<div v-if="error" class="rounded-lg bg-red-50 p-3 text-sm text-red-600">{{ error }}</div>
				<div v-if="loading && !t" class="rounded-lg bg-white p-6 text-center text-sm text-gray-500 shadow-sm">{{ __("Loading...") }}</div>

				<template v-if="t">
					<!-- summary -->
					<div class="flex flex-col gap-3 rounded-lg border-l-4 bg-white p-4 shadow-sm" :class="STATUS_BORDER[t.status] || 'border-gray-300'">
						<div class="flex items-start justify-between gap-3">
							<div class="min-w-0">
								<p class="text-base font-semibold">{{ t.title }}</p>
								<p class="mt-0.5 text-xs text-gray-500">
									{{ __(t.category) }} · {{ period(t) }}<template v-if="t.quarter && t.week"> · {{ t.quarter }} {{ t.week }}</template>
								</p>
							</div>
							<span class="shrink-0 rounded-full px-2 py-1 text-xs" :class="STATUS_CLASS[t.status] || 'bg-gray-100'">{{ __(t.status) }}</span>
						</div>
						<dl class="grid grid-cols-3 gap-x-2 gap-y-1 text-sm">
							<dt class="text-gray-500">{{ __("Assigned to") }}</dt>
							<dd class="col-span-2">{{ t.employee_name }}</dd>
							<dt class="text-gray-500">{{ __("Created by") }}</dt>
							<dd class="col-span-2">{{ t.assigned_by_name }}</dd>
						</dl>
						<p v-if="t.description" class="whitespace-pre-line text-sm text-gray-700">{{ t.description }}</p>
						<a v-if="t.attachment" :href="t.attachment" target="_blank" rel="noopener noreferrer" class="text-sm text-blue-600">
							📎 {{ fileName(t.attachment) }}
						</a>
						<div class="flex items-center gap-2">
							<div class="h-2 flex-1 rounded-full bg-gray-100">
								<div class="h-2 rounded-full bg-green-500" :style="{ width: Math.round(t.progress || 0) + '%' }"></div>
							</div>
							<span class="text-xs text-gray-600">{{ Math.round(t.progress || 0) }}% · {{ t.completed }}/{{ t.total }} {{ __("completed") }}</span>
						</div>
					</div>

					<!-- tasks -->
					<div class="flex flex-col gap-3">
						<h2 class="text-base font-semibold">{{ __("Tasks") }}</h2>
						<div
							v-for="task in t.tasks"
							:key="task.name"
							class="flex flex-col gap-2 rounded-lg border-l-4 bg-white p-4 shadow-sm"
							:class="[STATUS_BORDER[task.status] || 'border-gray-300', task.status === 'Cancelled' ? 'opacity-60' : '']"
						>
							<div class="flex items-start justify-between gap-2">
								<p class="text-sm font-semibold"><span class="text-gray-400">#{{ task.idx }}</span> {{ task.task_title }}</p>
								<span class="shrink-0 rounded-full px-2 py-0.5 text-xs" :class="STATUS_CLASS[task.status] || 'bg-gray-100'">
									{{ __(task.status) }}
								</span>
							</div>
							<p v-if="task.description" class="whitespace-pre-line text-sm text-gray-600">{{ task.description }}</p>
							<div class="flex flex-wrap gap-x-3 gap-y-1 text-xs text-gray-500">
								<span v-if="task.due_date" :class="overdue(task) ? 'text-red-600' : ''">{{ __("Due") }} {{ formatDate(task.due_date) }}</span>
								<span>{{ __(task.priority) }}</span>
								<span v-if="task.reopen_count" class="text-red-600">{{ __("reopened {0}x", [task.reopen_count]) }}</span>
								<span v-if="task.completed_on" class="text-green-700">✓ {{ task.completed_on }}</span>
							</div>
							<!-- reference file given with the task (desk / portal / app New Task, 6 Dec 2026) -->
							<a
								v-if="task.reference_file"
								:href="task.reference_file"
								target="_blank"
								rel="noopener noreferrer"
								class="flex items-center gap-2 rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-sm text-gray-700"
							>
								📎 <span class="truncate">{{ __("Reference") }}: {{ fileName(task.reference_file) }}</span>
								<span class="ml-auto shrink-0 text-xs font-medium">{{ __("Open") }}</span>
							</a>
							<a
								v-if="task.attachment"
								:href="task.attachment"
								target="_blank"
								rel="noopener noreferrer"
								class="flex items-center gap-2 rounded-lg border border-blue-200 bg-blue-50 px-3 py-2 text-sm text-blue-700"
							>
								📎 <span class="truncate">{{ fileName(task.attachment) }}</span>
								<span class="ml-auto shrink-0 text-xs font-medium">{{ __("View file") }}</span>
							</a>
							<p v-if="task.employee_remarks" class="text-xs text-gray-700">
								<span class="text-gray-500">{{ __("Remarks") }}:</span> {{ task.employee_remarks }}
							</p>

							<!-- what happens next -->
							<p v-if="task.status === 'Under Review'" class="rounded bg-amber-50 px-2 py-1 text-xs text-amber-800">
								{{ t.is_creator ? __("Open the file, check the work, then Approve or send it back for Rework.") : __("Waiting for {0} to check it.", [t.assigned_by_name]) }}
							</p>
							<p v-if="task.status === 'Reopened'" class="rounded bg-red-50 px-2 py-1 text-xs text-red-700">
								<b>{{ __("Rework") }}:</b> {{ task.rework_reason || __("see the conversation") }}
								<template v-if="t.is_employee"> - {{ __("fix it and upload again.") }}</template>
							</p>

							<!-- employee: Start, then the upload box stays open on the card -->
							<button
								v-if="task.status === 'Open' && task.can_start"
								type="button"
								class="w-full rounded-lg bg-blue-600 py-2 text-sm font-medium text-white disabled:opacity-50"
								:disabled="busy"
								@click="act('start_task', { row: task.name })"
							>
								▶ {{ __("Start") }}
							</button>
							<div
								v-if="task.can_submit && task.status !== 'Open'"
								class="flex flex-col gap-2 rounded-lg border border-green-200 bg-green-50 p-3"
							>
								<label class="text-sm font-medium text-green-900">⬆ {{ __("Upload your work") }} <span class="text-red-500">*</span></label>
								<input
									:key="upload(task).key"
									type="file"
									class="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm"
									@change="upload(task).file = $event.target.files?.[0] || null"
								/>
								<p v-if="task.attachment && !upload(task).file" class="text-xs text-gray-600">
									{{ __("Uploaded: {0} - choose a file to replace it", [fileName(task.attachment)]) }}
								</p>
								<textarea
									v-model="upload(task).remarks"
									rows="2"
									class="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm"
									:placeholder="__('Remarks - what you did (optional)')"
								></textarea>
								<p v-if="upload(task).error" class="text-sm text-red-600">{{ upload(task).error }}</p>
								<button
									type="button"
									class="w-full rounded-lg bg-green-600 py-2.5 text-sm font-medium text-white disabled:opacity-50"
									:disabled="busy"
									@click="submitWork(task)"
								>
									{{ busy ? __("Uploading...") : "✓ " + __("Submit for review") }}
								</button>
							</div>

							<!-- creator: check the file, then approve or send back for rework -->
							<div v-if="panel?.row !== task.name && (task.can_approve || task.can_reopen)" class="flex flex-wrap gap-2">
								<button
									v-if="task.can_approve"
									type="button"
									class="flex-1 rounded-lg bg-green-600 py-2 text-sm font-medium text-white"
									@click="openPanel(task, 'approve')"
								>
									✓ {{ __("Approve") }}
								</button>
								<button
									v-if="task.can_reopen"
									type="button"
									class="flex-1 rounded-lg border border-red-500 py-2 text-sm font-medium text-red-600"
									@click="openPanel(task, 'reopen')"
								>
									↩ {{ __("Rework") }}
								</button>
							</div>
							<button
								v-if="task.can_cancel && panel?.row !== task.name"
								type="button"
								class="self-start text-xs text-gray-500 underline"
								@click="openPanel(task, 'cancel')"
							>
								{{ __("Cancel this task") }}
							</button>

							<!-- action panel -->
							<div v-if="panel?.row === task.name" class="flex flex-col gap-2 rounded-lg p-3" :class="PANEL[panel.kind].box">
								<p class="text-sm font-medium">{{ PANEL[panel.kind].title }}</p>
								<template v-if="panel.kind === 'submit'">
									<input
										type="file"
										class="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm"
										@change="panel.file = $event.target.files?.[0] || null"
									/>
									<p v-if="task.attachment && !panel.file" class="text-xs text-gray-600">
										{{ __("Uploaded: {0} - choose a file to replace it", [fileName(task.attachment)]) }}
									</p>
								</template>
								<textarea
									v-model="panel.text"
									rows="2"
									class="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm"
									:placeholder="PANEL[panel.kind].placeholder"
								></textarea>
								<div class="flex gap-2">
									<button type="button" class="flex-1 rounded-lg border border-gray-300 bg-white py-2 text-sm" @click="panel = null">
										{{ __("Back") }}
									</button>
									<button
										type="button"
										class="flex-1 rounded-lg py-2 text-sm font-medium text-white disabled:opacity-50"
										:class="PANEL[panel.kind].button"
										:disabled="busy || (panel.kind === 'reopen' && !panel.text.trim())"
										@click="runPanel(task)"
									>
										{{ busy ? __("Saving...") : PANEL[panel.kind].action }}
									</button>
								</div>
							</div>

							<!-- this task's conversation (like the complaint chat) -->
							<button
								type="button"
								class="flex items-center gap-1 self-start text-sm font-medium text-blue-600"
								@click="toggleChat(task.name)"
							>
								💬 {{ task.conversation.length ? __("Conversation ({0})", [task.conversation.length]) : __("Conversation") }}
								<span class="text-xs">{{ openChat === task.name ? "▲" : "▼" }}</span>
							</button>
							<div v-if="openChat === task.name" class="flex flex-col gap-2 rounded-lg bg-gray-50 p-3">
								<p v-if="!task.conversation.length" class="text-sm text-gray-500">{{ __("No messages yet.") }}</p>
								<div
									v-for="(m, i) in task.conversation"
									:key="i"
									class="max-w-[85%] rounded-lg p-3 text-sm"
									:class="m.mine ? 'self-end bg-gray-900 text-white' : 'self-start bg-white shadow-sm'"
								>
									<p class="text-xs" :class="m.mine ? 'text-gray-300' : 'text-gray-500'">{{ m.by }} · {{ m.on }}</p>
									<p class="mt-1 whitespace-pre-line">{{ m.message }}</p>
								</div>
								<div class="flex gap-2">
									<textarea
										v-model="chatText"
										rows="2"
										class="flex-1 rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm"
										:placeholder="__('Write a message')"
									></textarea>
									<button
										type="button"
										class="rounded-lg bg-gray-900 px-4 text-sm font-medium text-white disabled:opacity-50"
										:disabled="busy || !chatText.trim()"
										@click="sendMessage(task)"
									>
										{{ __("Send") }}
									</button>
								</div>
							</div>

							<!-- this task's history (status changes) -->
							<details v-if="task.history.length" class="rounded-lg border border-gray-100 p-3">
								<summary class="text-sm font-semibold">{{ __("History") }}</summary>
								<ol class="mt-3 flex flex-col gap-2 border-l border-gray-200 pl-3">
									<li v-for="(h, i) in task.history" :key="i" class="text-sm">
										<p class="font-medium">{{ __(h.event) }}</p>
										<p v-if="h.message" class="whitespace-pre-line text-gray-600">{{ h.message }}</p>
										<a v-if="h.attachment" :href="h.attachment" target="_blank" rel="noopener noreferrer" class="text-xs text-blue-600">
											📎 {{ fileName(h.attachment) }}
										</a>
										<p class="text-xs text-gray-400">{{ h.by }} · {{ h.on }}</p>
									</li>
								</ol>
							</details>
						</div>

						<!-- creator: one more task -->
						<template v-if="t.can_add">
							<button
								v-if="!adding"
								type="button"
								class="w-full rounded-lg border border-dashed border-gray-400 py-2 text-sm font-medium text-gray-700"
								@click="adding = { task_title: '', due_date: t.to_date, priority: 'Medium', description: '', file: null }"
							>
								+ {{ __("Add task") }}
							</button>
							<div v-else class="flex flex-col gap-2 rounded-lg bg-white p-4 shadow-sm">
								<input
									v-model="adding.task_title"
									type="text"
									maxlength="140"
									class="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
									:placeholder="__('What has to be done')"
								/>
								<div class="grid grid-cols-2 gap-2">
									<input v-model="adding.due_date" type="date" class="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm" />
									<select v-model="adding.priority" class="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm">
										<option v-for="p in PRIORITIES" :key="p" :value="p">{{ __(p) }}</option>
									</select>
								</div>
								<textarea
									v-model="adding.description"
									rows="2"
									class="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
									:placeholder="__('Details (optional)')"
								></textarea>
								<div class="flex flex-wrap items-center gap-2">
									<label class="cursor-pointer rounded-lg border border-gray-300 px-3 py-1.5 text-xs">
										📎 {{ adding.file ? __("Change file") : __("Attach a file") }}
										<input
											type="file"
											class="hidden"
											@change="(e) => ((adding.file = e.target.files?.[0] || null), (e.target.value = ''))"
										/>
									</label>
									<span v-if="adding.file" class="flex min-w-0 items-center gap-1 text-xs text-gray-700">
										<span class="truncate">{{ adding.file.name }}</span>
										<button type="button" class="px-1 text-gray-400" :aria-label="__('Remove file')" @click="adding.file = null">×</button>
									</span>
								</div>
								<div class="flex gap-2">
									<button type="button" class="flex-1 rounded-lg border border-gray-300 py-2 text-sm" @click="adding = null">{{ __("Cancel") }}</button>
									<button
										type="button"
										class="flex-1 rounded-lg bg-gray-900 py-2 text-sm font-medium text-white disabled:opacity-50"
										:disabled="busy || !adding.task_title.trim()"
										@click="addTask"
									>
										{{ __("Add") }}
									</button>
								</div>
							</div>
						</template>
					</div>

					<!-- messages written before the chat was per task -->
					<div v-if="t.general_messages.length" class="flex flex-col gap-2">
						<h2 class="text-sm font-semibold text-gray-600">{{ __("Earlier messages") }}</h2>
						<div
							v-for="(m, i) in t.general_messages"
							:key="i"
							class="max-w-[85%] rounded-lg p-3 text-sm"
							:class="m.mine ? 'self-end bg-gray-900 text-white' : 'self-start bg-white shadow-sm'"
						>
							<p class="text-xs" :class="m.mine ? 'text-gray-300' : 'text-gray-500'">{{ m.by }} · {{ m.on }}</p>
							<p class="mt-1 whitespace-pre-line">{{ m.message }}</p>
						</div>
					</div>

					<!-- the assignment's history -->
					<details class="rounded-lg bg-white p-4 shadow-sm">
						<summary class="text-sm font-semibold">{{ __("History") }}</summary>
						<ol class="mt-3 flex flex-col gap-2 border-l border-gray-200 pl-3">
							<li v-for="(h, i) in allHistory" :key="i" class="text-sm">
								<p class="font-medium">{{ __(h.event) }}<template v-if="h.task_title"> · {{ h.task_title }}</template></p>
								<p v-if="h.message" class="whitespace-pre-line text-gray-600">{{ h.message }}</p>
								<p class="text-xs text-gray-400">{{ h.by }} · {{ h.on }}</p>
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
import { PRIORITIES, STATUS_BORDER, STATUS_CLASS, fileName, formatDate, get, localDate, period, post, postForm, uploadFile } from "./api"

const __ = inject("$translate")
const router = useRouter()
const props = defineProps({ id: { type: String, required: true } })

const t = ref(null)
const loading = ref(false)
const busy = ref(false)
const error = ref("")
const chatText = ref("")
const openChat = ref(null)
const panel = ref(null)
const adding = ref(null)

// everything that happened, in order (assignment + every task)
const allHistory = computed(() => t.value?.all_history || [])

const PANEL = {
	submit: {
		title: __("Complete the task"),
		placeholder: __("Remarks - what you did (optional if you upload a file)"),
		action: __("Submit for review"),
		button: "bg-green-600",
		box: "bg-green-50",
	},
	approve: {
		title: __("Is the work correct?"),
		placeholder: __("Note to the employee (optional)"),
		action: __("Approve"),
		button: "bg-green-600",
		box: "bg-green-50",
	},
	reopen: {
		title: __("What has to be reworked?"),
		placeholder: __("The employee will see this"),
		action: __("Send for rework"),
		button: "bg-red-600",
		box: "bg-red-50",
	},
	cancel: {
		title: __("Cancel this task? It will not count in the progress."),
		placeholder: __("Reason (optional)"),
		action: __("Cancel task"),
		button: "bg-gray-700",
		box: "bg-gray-50",
	},
}

const overdue = (task) => task.due_date && ["Open", "In Progress", "Reopened"].includes(task.status) && task.due_date < localDate()

async function load() {
	loading.value = true
	error.value = ""
	try {
		t.value = await get("get_task", { name: props.id })
	} catch (e) {
		error.value = e.message
	} finally {
		loading.value = false
	}
}

async function act(method, params = {}, file = null) {
	busy.value = true
	error.value = ""
	try {
		const args = { name: props.id, ...params }
		t.value = method === "submit_task" ? await postForm(method, args, file) : await post(method, args)
		panel.value = null
		return true
	} catch (e) {
		error.value = e.message
		window.scrollTo({ top: 0, behavior: "smooth" })
		return false
	} finally {
		busy.value = false
	}
}

// the upload box of each task (file + remarks), open on In Progress / Reopened tasks
const uploads = ref({})
function upload(task) {
	if (!uploads.value[task.name]) uploads.value[task.name] = { file: null, remarks: task.employee_remarks || "", error: "", key: 0 }
	return uploads.value[task.name]
}
async function submitWork(task) {
	const u = upload(task)
	u.error = ""
	if (!u.file && !task.attachment) return (u.error = __("Choose the file of your work first."))
	if (await act("submit_task", { row: task.name, remarks: u.remarks.trim() }, u.file)) delete uploads.value[task.name]
	else u.error = error.value
}

function openPanel(task, kind) {
	adding.value = null
	panel.value = { row: task.name, kind, text: kind === "submit" ? task.employee_remarks || "" : "", file: null }
}

function runPanel(task) {
	const p = panel.value
	const text = p.text.trim()
	if (p.kind === "submit") {
		if (!p.file && !task.attachment && !text) return (error.value = __("Upload the file of your work or write what you did."))
		return act("submit_task", { row: task.name, remarks: text }, p.file)
	}
	if (p.kind === "approve") return act("approve_task", { row: task.name, note: text })
	if (p.kind === "reopen") return act("reopen_task", { row: task.name, reason: text })
	return act("cancel_task", { row: task.name, reason: text })
}

async function addTask() {
	const a = adding.value
	let reference_file
	if (a.file) {
		busy.value = true
		try {
			reference_file = await uploadFile(a.file)
		} catch (e) {
			busy.value = false
			return (error.value = e.message)
		}
	}
	const args = { task_title: a.task_title.trim(), due_date: a.due_date, priority: a.priority, description: a.description, reference_file }
	if (await act("add_task", args)) adding.value = null
}

function toggleChat(row) {
	openChat.value = openChat.value === row ? null : row
	chatText.value = ""
}
async function sendMessage(task) {
	if (await act("post_message", { row: task.name, message: chatText.value.trim() })) chatText.value = ""
}

function back() {
	if (window.history.length > 1) router.back()
	else router.push({ name: "EmployeeTasksDashboard" })
}

watch(() => props.id, load)
onMounted(load)
</script>
