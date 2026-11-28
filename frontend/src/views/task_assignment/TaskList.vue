<template>
	<BaseLayout>
		<template #body>
			<!-- My Tasks = Task Assignments (arown/task_assignment.py): tasks given to me / tasks I gave, + New Task -->
			<div class="flex flex-col gap-4 p-4 pb-24">
				<div class="flex items-center justify-between gap-2">
					<div class="flex items-center gap-2">
						<button type="button" class="flex h-9 w-9 items-center justify-center rounded-full" @click="back">
							<span class="text-3xl leading-none">‹</span>
						</button>
						<h1 class="text-xl font-semibold">{{ showForm ? __("New Task") : __("My Tasks") }}</h1>
					</div>
					<button
						v-if="!showForm"
						type="button"
						class="rounded-lg bg-gray-900 px-4 py-2 text-sm font-medium text-white"
						@click="openForm"
					>
						+ {{ __("New Task") }}
					</button>
				</div>

				<div v-if="error" class="rounded-lg bg-red-50 p-3 text-sm text-red-600">{{ error }}</div>

				<!-- ===================== NEW TASK ===================== -->
				<div v-if="showForm" class="flex flex-col gap-4 rounded-lg bg-white p-4 shadow-sm">
					<div class="flex flex-col gap-1">
						<label class="text-sm font-medium">{{ __("Title") }} *</label>
						<input
							v-model="form.title"
							type="text"
							maxlength="140"
							class="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
							:placeholder="__('e.g. Quality check - this week')"
						/>
					</div>

					<div class="flex flex-col gap-1">
						<label class="text-sm font-medium">{{ __("Category") }}</label>
						<div class="flex flex-wrap gap-2">
							<button
								v-for="c in CATEGORIES"
								:key="c"
								type="button"
								class="rounded-full border px-3 py-1 text-xs"
								:class="form.category === c ? 'border-gray-900 bg-gray-900 text-white' : 'border-gray-300 text-gray-600'"
								@click="form.category = c"
							>
								{{ __(c) }}
							</button>
						</div>
					</div>

					<div class="flex flex-col gap-1">
						<label class="text-sm font-medium">{{ __("Assign To") }} *</label>
						<input
							v-model="employeeSearch"
							type="text"
							class="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
							:placeholder="__('Search the employee')"
						/>
						<select v-model="form.employee" class="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm">
							<option value="">{{ loadingEmployees ? __("Loading...") : __("Select the employee") }}</option>
							<option v-for="e in filteredEmployees" :key="e.name" :value="e.name">
								{{ e.employee_name }}{{ e.designation ? " · " + e.designation : "" }}
							</option>
						</select>
					</div>

					<div class="flex flex-col gap-1">
						<label class="text-sm font-medium">{{ __("Period") }} *</label>
						<div class="grid grid-cols-2 gap-2">
							<input v-model="form.from_date" type="date" class="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm" @change="onFrom" />
							<input
								v-model="form.to_date"
								type="date"
								:min="form.from_date"
								class="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
							/>
						</div>
						<div class="flex gap-2 text-xs">
							<button type="button" class="rounded-full border border-gray-300 px-3 py-1" @click="setPeriod(0)">{{ __("Today") }}</button>
							<button type="button" class="rounded-full border border-gray-300 px-3 py-1" @click="setPeriod(6)">{{ __("7 days") }}</button>
						</div>
					</div>

					<div class="flex flex-col gap-2">
						<label class="text-sm font-medium">{{ __("Tasks") }} *</label>
						<div v-for="(t, i) in form.tasks" :key="i" class="flex flex-col gap-2 rounded-lg border border-gray-200 bg-gray-50 p-3">
							<div class="flex items-center gap-2">
								<span class="text-xs text-gray-400">#{{ i + 1 }}</span>
								<input
									v-model="t.task_title"
									type="text"
									maxlength="140"
									class="flex-1 rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm"
									:placeholder="__('What has to be done')"
								/>
								<button
									v-if="form.tasks.length > 1"
									type="button"
									class="px-1 text-lg text-gray-400"
									:aria-label="__('Remove task')"
									@click="form.tasks.splice(i, 1)"
								>
									×
								</button>
							</div>
							<div class="grid grid-cols-2 gap-2">
								<input
									v-model="t.due_date"
									type="date"
									:min="form.from_date"
									:max="form.to_date"
									:aria-label="__('Due date')"
									class="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm"
								/>
								<select v-model="t.priority" class="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm">
									<option v-for="p in PRIORITIES" :key="p" :value="p">{{ __(p) }}</option>
								</select>
							</div>
							<textarea
								v-model="t.description"
								rows="2"
								class="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm"
								:placeholder="__('Details (optional)')"
							></textarea>
						</div>
						<button type="button" class="self-start text-sm font-medium text-blue-600" @click="form.tasks.push(emptyTask())">
							+ {{ __("Add another task") }}
						</button>
					</div>

					<div class="flex flex-col gap-1">
						<label class="text-sm font-medium">{{ __("Instructions") }}</label>
						<textarea
							v-model="form.description"
							rows="3"
							class="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
							:placeholder="__('Optional - for all the tasks')"
						></textarea>
					</div>

					<div class="flex gap-2">
						<button type="button" class="flex-1 rounded-lg border border-gray-300 py-2 text-sm" @click="closeForm">
							{{ __("Cancel") }}
						</button>
						<button
							type="button"
							class="flex-1 rounded-lg bg-gray-900 py-2 text-sm font-medium text-white disabled:opacity-50"
							:disabled="saving"
							@click="submit"
						>
							{{ saving ? __("Saving...") : __("Assign") }}
						</button>
					</div>
				</div>

				<!-- ===================== LISTS ===================== -->
				<template v-else>
					<div class="grid grid-cols-2 gap-1 rounded-lg bg-gray-100 p-1">
						<button
							v-for="v in views"
							:key="v.key"
							type="button"
							class="rounded-md py-2 text-sm font-medium"
							:class="view === v.key ? 'bg-white shadow-sm' : 'text-gray-500'"
							@click="switchView(v.key)"
						>
							{{ v.label }}
							<span v-if="v.count" class="ml-1 rounded-full bg-gray-900 px-2 text-xs text-white">{{ v.count }}</span>
						</button>
					</div>

					<div class="flex gap-2 overflow-x-auto">
						<button
							v-for="g in groups"
							:key="g.key"
							type="button"
							class="whitespace-nowrap rounded-full border px-3 py-1 text-xs"
							:class="group === g.key ? 'border-gray-900 bg-gray-900 text-white' : 'border-gray-300 text-gray-600'"
							@click="group = g.key; load()"
						>
							{{ g.label }}<template v-if="counts[g.key]"> ({{ counts[g.key] }})</template>
						</button>
					</div>

					<div v-if="loading" class="rounded-lg bg-white p-6 text-center text-sm text-gray-500 shadow-sm">{{ __("Loading...") }}</div>
					<div v-else-if="!tasks.length" class="rounded-lg bg-white p-6 text-center text-sm text-gray-500 shadow-sm">
						{{ view === "mine" ? __("No tasks for you here.") : __("You have not given tasks here. Use + New Task.") }}
					</div>

					<button
						v-for="t in tasks"
						v-else
						:key="t.name"
						type="button"
						class="flex flex-col gap-2 rounded-lg border-l-4 bg-white p-4 text-left shadow-sm"
						:class="STATUS_BORDER[t.status] || 'border-gray-300'"
						@click="open(t.name)"
					>
						<div class="flex items-start justify-between gap-3">
							<div class="min-w-0">
								<p class="truncate text-base font-semibold">{{ t.title }}</p>
								<p class="mt-0.5 text-xs text-gray-500">{{ t.name }} · {{ __(t.category) }} · {{ period(t) }}</p>
							</div>
							<span class="shrink-0 rounded-full px-2 py-1 text-xs" :class="STATUS_CLASS[t.status] || 'bg-gray-100'">
								{{ __(t.status) }}
							</span>
						</div>
						<div class="flex w-full items-center gap-2">
							<div class="h-1.5 flex-1 rounded-full bg-gray-100">
								<div class="h-1.5 rounded-full bg-green-500" :style="{ width: Math.round(t.progress || 0) + '%' }"></div>
							</div>
							<span class="text-xs text-gray-500">{{ t.completed }}/{{ t.total }} {{ __("completed") }}</span>
						</div>
						<div class="flex flex-wrap gap-2 text-xs">
							<span v-if="view === 'created' && t.to_review" class="rounded bg-amber-50 px-2 py-0.5 font-medium text-amber-800">
								{{ __("{0} to check", [t.to_review]) }}
							</span>
							<span v-if="view === 'mine' && t.to_do" class="rounded bg-blue-50 px-2 py-0.5 text-blue-700">
								{{ __("{0} to do", [t.to_do]) }}
							</span>
							<span v-if="t.reopened" class="rounded bg-red-50 px-2 py-0.5 text-red-700">{{ __("{0} reopened", [t.reopened]) }}</span>
							<span v-if="t.messages" class="text-gray-500">💬 {{ t.messages }}</span>
							<span class="text-gray-500">
								{{ view === "mine" ? __("From") + ": " + t.assigned_by_name : __("To") + ": " + t.employee_name }}
							</span>
						</div>
					</button>
				</template>
			</div>
		</template>
	</BaseLayout>
</template>

<script setup>
import { computed, inject, onMounted, ref } from "vue"
import { useRouter } from "vue-router"
import { onIonViewWillEnter } from "@ionic/vue"

import BaseLayout from "@/components/BaseLayout.vue"
import { CATEGORIES, PRIORITIES, STATUS_BORDER, STATUS_CLASS, get, localDate, period, post } from "./api"

const __ = inject("$translate")
const router = useRouter()

const view = ref("mine")
const group = ref("open")
const tasks = ref([])
const counts = ref({})
const badges = ref({ mine_open: 0, to_review: 0, is_employee: true })
const loading = ref(true)
const error = ref("")

const views = computed(() => [
	{ key: "mine", label: __("Assigned to me"), count: badges.value.mine_open },
	{ key: "created", label: __("Created by me"), count: badges.value.to_review },
])
const groups = computed(() => [
	{ key: "open", label: __("Open") },
	{ key: "review", label: __("Under Review") },
	{ key: "completed", label: __("Completed") },
	{ key: "all", label: __("All") },
])

async function load() {
	loading.value = true
	error.value = ""
	try {
		const result = await get("get_task_list", { view: view.value, group: group.value })
		tasks.value = result.tasks
		counts.value = result.counts
		badges.value = await get("get_counts")
	} catch (e) {
		error.value = e.message
		tasks.value = []
	} finally {
		loading.value = false
	}
}

function switchView(key) {
	view.value = key
	group.value = key === "created" && badges.value.to_review ? "review" : "open"
	load()
}

// ---------------------------------------------------------------- new task
const showForm = ref(false)
const saving = ref(false)
const employees = ref([])
const loadingEmployees = ref(false)
const employeeSearch = ref("")
const emptyTask = () => ({ task_title: "", due_date: "", priority: "Medium", description: "" })
const emptyForm = () => ({
	title: "",
	category: "General",
	employee: "",
	from_date: localDate(),
	to_date: localDate(6),
	description: "",
	tasks: [emptyTask()],
})
const form = ref(emptyForm())
const filteredEmployees = computed(() => {
	const q = employeeSearch.value.trim().toLowerCase()
	return q ? employees.value.filter((e) => `${e.employee_name} ${e.name} ${e.designation || ""}`.toLowerCase().includes(q)) : employees.value
})

async function openForm() {
	form.value = emptyForm()
	employeeSearch.value = ""
	error.value = ""
	showForm.value = true
	if (employees.value.length) return
	loadingEmployees.value = true
	try {
		employees.value = await get("search_employees")
	} catch (e) {
		error.value = e.message
	} finally {
		loadingEmployees.value = false
	}
}
function closeForm() {
	showForm.value = false
	error.value = ""
}
function setPeriod(days) {
	form.value.from_date = localDate()
	form.value.to_date = localDate(days)
}
function onFrom() {
	const f = form.value
	if (f.from_date && (!f.to_date || f.to_date < f.from_date)) f.to_date = f.from_date
}

async function submit() {
	const f = form.value
	const list = f.tasks.filter((t) => t.task_title.trim())
	if (!f.title.trim()) return (error.value = __("Write a title"))
	if (!f.employee) return (error.value = __("Choose who does the tasks"))
	if (!f.from_date || !f.to_date) return (error.value = __("Set the period"))
	if (!list.length) return (error.value = __("Add at least one task"))
	saving.value = true
	error.value = ""
	try {
		const r = await post("create_task", {
			title: f.title.trim(),
			category: f.category,
			employee: f.employee,
			from_date: f.from_date,
			to_date: f.to_date,
			description: f.description,
			tasks: JSON.stringify(list),
		})
		showForm.value = false
		open(r.name)
	} catch (e) {
		error.value = e.message
	} finally {
		saving.value = false
	}
}

function open(id) {
	router.push({ name: "TaskAssignmentDetailView", params: { id } })
}
function back() {
	if (showForm.value) return closeForm()
	router.push("/home")
}

// Ionic keeps the page alive: reload when coming back from a task (the first entry loads in onMounted)
let entered = false
onMounted(load)
onIonViewWillEnter(() => {
	if (entered && !showForm.value) load()
	entered = true
})
</script>
