<template>
	<BaseLayout :pageTitle="__('My Tasks')">
		<template #body>
			<!--
				Employee Task = one task sheet: many tasks for a period (one day, a week, ...) - arown app,
				arown/employee_task.py. Flow (20 Nov 2026, user):
				- HR / Admin or a manager assigns tasks (desk, or here: Assigned by me > Assign Tasks).
				- The employee sees them under My Tasks: Start -> In Progress, Complete = upload the proof -> Completed.
				- Each task has a conversation between the employee and the person who assigned it.
				- The assigner can send a completed task back (Correction Needed) or add more tasks at any time.
			-->
			<div class="flex flex-col gap-4 p-4 pb-24">
				<!-- My Tasks / Assigned by me -->
				<div v-if="modes.length > 1" class="grid grid-cols-2 gap-1 rounded-lg bg-gray-100 p-1 text-sm">
					<button
						v-for="m in modes"
						:key="m.value"
						type="button"
						class="rounded-md py-2 font-medium"
						:class="mode === m.value ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500'"
						@click="setMode(m.value)"
					>
						{{ m.label }}
					</button>
				</div>

				<!-- Assign Tasks (HR / Admin / managers) -->
				<button
					v-if="isReviewer && counts.can_assign && !assignForm"
					type="button"
					class="w-full rounded-lg bg-gray-900 py-2.5 text-sm font-medium text-white"
					@click="openAssign"
				>
					+ {{ __("Assign Tasks") }}
				</button>

				<div v-if="assignForm" class="flex flex-col gap-3 rounded-lg bg-white p-4 shadow-sm">
					<h2 class="text-base font-semibold">{{ __("Assign Tasks") }}</h2>

					<div class="flex flex-col gap-1">
						<label class="text-sm font-medium">{{ __("Employee") }} *</label>
						<select v-model="assignForm.employee" class="w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm">
							<option value="">{{ assignForm.loading ? __("Loading...") : __("Select the employee") }}</option>
							<option v-for="e in assignForm.employees" :key="e.name" :value="e.name">
								{{ e.employee_name }}{{ e.designation ? " · " + e.designation : "" }}
							</option>
						</select>
						<p v-if="!assignForm.loading && !assignForm.employees.length" class="text-xs text-red-600">
							{{ __("No one reports to you yet (Employee > Reports To).") }}
						</p>
					</div>

					<div class="flex flex-col gap-1">
						<label class="text-sm font-medium">{{ __("Title") }}</label>
						<input
							v-model="assignForm.title"
							type="text"
							maxlength="140"
							class="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
							:placeholder="__('Optional, e.g. Week 2 marketing')"
						/>
					</div>

					<div class="grid grid-cols-2 gap-2">
						<div class="flex flex-col gap-1">
							<label class="text-sm font-medium">{{ __("From") }} *</label>
							<input
								v-model="assignForm.from_date"
								type="date"
								class="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
								@change="onFromChange"
							/>
						</div>
						<div class="flex flex-col gap-1">
							<label class="text-sm font-medium">{{ __("To") }} *</label>
							<input
								v-model="assignForm.to_date"
								type="date"
								:min="assignForm.from_date"
								class="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
							/>
						</div>
					</div>
					<div class="flex gap-2 text-xs">
						<button type="button" class="rounded-full border border-gray-300 px-3 py-1" @click="setPeriod(0)">
							{{ __("Today only") }}
						</button>
						<button type="button" class="rounded-full border border-gray-300 px-3 py-1" @click="setPeriod(6)">
							{{ __("7 days") }}
						</button>
					</div>

					<div class="flex flex-col gap-1">
						<label class="text-sm font-medium">{{ __("Instructions") }}</label>
						<textarea
							v-model="assignForm.description"
							rows="2"
							class="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
							:placeholder="__('Optional, for all the tasks')"
						></textarea>
					</div>

					<div class="flex flex-col gap-2">
						<label class="text-sm font-medium">{{ __("Tasks") }} *</label>
						<div
							v-for="(t, i) in assignForm.tasks"
							:key="i"
							class="flex flex-col gap-2 rounded-lg border border-gray-200 bg-gray-50 p-3"
						>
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
									v-if="assignForm.tasks.length > 1"
									type="button"
									class="px-1 text-lg text-gray-400"
									:aria-label="__('Remove task')"
									@click="assignForm.tasks.splice(i, 1)"
								>
									×
								</button>
							</div>
							<div class="grid grid-cols-2 gap-2">
								<input
									v-model="t.due_date"
									type="date"
									:min="assignForm.from_date"
									:max="assignForm.to_date"
									:title="__('Due date (default: To date)')"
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
						<button type="button" class="self-start text-sm font-medium text-blue-600" @click="assignForm.tasks.push(emptyTask())">
							+ {{ __("Add another task") }}
						</button>
					</div>

					<p v-if="assignForm.error" class="text-sm text-red-600">{{ assignForm.error }}</p>
					<div class="flex gap-2">
						<button type="button" class="flex-1 rounded-lg border border-gray-300 py-2.5 text-sm" @click="assignForm = null">
							{{ __("Cancel") }}
						</button>
						<button
							type="button"
							class="flex-1 rounded-lg bg-gray-900 py-2.5 text-sm font-medium text-white disabled:opacity-50"
							:disabled="saving"
							@click="submitAssign"
						>
							{{ saving ? __("Saving...") : __("Assign") }}
						</button>
					</div>
				</div>

				<!-- Filter -->
				<div class="flex rounded-lg bg-gray-100 p-1 text-sm">
					<button
						v-for="option in filterOptions"
						:key="option.value"
						type="button"
						class="flex-1 rounded-md px-3 py-1.5 font-medium"
						:class="filter === option.value ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500'"
						@click="setFilter(option.value)"
					>
						{{ option.label }}
					</button>
				</div>

				<div v-if="errorMessage" class="rounded-lg bg-red-50 p-3 text-sm text-red-600">{{ errorMessage }}</div>

				<div v-if="loading" class="rounded-lg bg-white p-6 text-center text-gray-500 shadow-sm">
					{{ __("Loading tasks...") }}
				</div>

				<div
					v-else-if="sheets.length === 0"
					class="flex flex-col items-center gap-2 rounded-lg bg-white p-6 text-center shadow-sm"
				>
					<FeatherIcon name="check-square" class="h-8 w-8 text-gray-300" />
					<p class="text-gray-500">{{ emptyText }}</p>
					<p v-if="!isReviewer" class="text-xs text-gray-400">{{ __("Tasks assigned to you will appear here.") }}</p>
				</div>

				<!-- Sheets -->
				<template v-else>
					<div v-for="sheet in sheets" :key="sheet.name" class="rounded-lg bg-white shadow-sm">
						<button type="button" class="flex w-full flex-col gap-2 p-4 text-left" @click="toggleSheet(sheet.name)">
							<div class="flex w-full items-start justify-between gap-3">
								<div class="flex min-w-0 flex-col">
									<span v-if="isReviewer" class="text-base font-semibold text-gray-900">{{ sheet.employee_name }}</span>
									<span :class="isReviewer ? 'text-sm text-gray-700' : 'text-base font-semibold text-gray-900'">
										{{ sheet.title || periodText(sheet) }}
									</span>
									<span v-if="sheet.title" class="text-xs text-gray-500">{{ periodText(sheet) }}</span>
								</div>
								<div class="flex shrink-0 items-center gap-2">
									<span class="rounded-full px-2 py-1 text-xs font-medium" :class="sheetStatusClass(sheet.status)">
										{{ __(sheet.status) }}
									</span>
									<span v-if="isReviewer && sheet.to_review" class="rounded-full bg-amber-100 px-2 py-1 text-xs font-medium text-amber-800">
										{{ __("{0} to review", [sheet.to_review]) }}
									</span>
									<span v-if="sheet.corrections" class="rounded-full bg-red-100 px-2 py-1 text-xs font-medium text-red-700">
										{{ __("{0} to correct", [sheet.corrections]) }}
									</span>
									<FeatherIcon :name="isOpen(sheet.name) ? 'chevron-up' : 'chevron-down'" class="h-4 w-4 text-gray-500" />
								</div>
							</div>
							<div class="flex w-full items-center gap-2">
								<div class="h-1.5 flex-1 rounded-full bg-gray-100">
									<div class="h-1.5 rounded-full bg-green-500" :style="{ width: percent(sheet.progress) + '%' }"></div>
								</div>
								<span class="text-xs text-gray-500">
									{{ percent(sheet.progress) }}% · {{ sheet.approved_tasks }}/{{ sheet.total_tasks }} {{ __("approved") }}
								</span>
							</div>
						</button>

						<div v-if="isOpen(sheet.name)" class="flex flex-col gap-3 border-t px-4 pb-4 pt-3">
							<div class="flex flex-col gap-1 text-sm">
								<div v-if="sheet.assigned_by_name && !isReviewer">
									<span class="text-gray-500">{{ __("Assigned By") }}:</span>
									<span class="ml-1">{{ sheet.assigned_by_name }}</span>
								</div>
								<div v-if="sheet.description">
									<p class="text-gray-500">{{ __("Instructions") }}</p>
									<p class="whitespace-pre-line text-gray-700">{{ sheet.description }}</p>
								</div>
								<a
									v-if="sheet.attachment"
									:href="sheet.attachment"
									target="_blank"
									rel="noopener noreferrer"
									class="mt-1 flex items-center gap-2 rounded-lg border px-3 py-2 text-gray-700"
								>
									<FeatherIcon name="file-text" class="h-4 w-4" />
									<span class="truncate">{{ __("Task Document") }}: {{ fileName(sheet.attachment) }}</span>
								</a>
							</div>

							<!-- Task rows -->
							<div
								v-for="task in sheet.tasks"
								:key="task.name"
								class="flex flex-col gap-2 rounded-lg border border-l-4 p-3"
								:class="[STATUS_BORDER[task.status] || 'border-l-orange-500', task.status === 'Cancelled' ? 'opacity-60' : '']"
							>
								<div class="flex items-start justify-between gap-2">
									<h3 class="text-sm font-semibold text-gray-900">
										<span class="text-gray-400">#{{ task.task_no || task.idx }}</span>
										{{ task.task_title }}
									</h3>
									<span class="shrink-0 rounded-full px-2 py-0.5 text-xs font-medium" :class="statusClass(task.status)">
										{{ __(task.status) }}
									</span>
								</div>

								<p v-if="task.description" class="whitespace-pre-line text-sm text-gray-600">{{ task.description }}</p>

								<div class="flex flex-wrap gap-x-4 gap-y-1 text-xs">
									<span v-if="task.due_date" :class="isOverdue(task) ? 'text-red-600' : 'text-gray-500'">
										{{ __("Due") }}: {{ formatDate(task.due_date) }}
									</span>
									<span v-if="task.priority" class="text-gray-500">{{ __("Priority") }}: {{ __(task.priority) }}</span>
									<span v-if="task.completion_date" class="text-gray-500">
										{{ __("Completed On") }}: {{ formatDate(task.completion_date) }}
									</span>
								</div>

								<div v-if="task.status !== 'Cancelled'" class="flex items-center gap-2">
									<div class="h-1 flex-1 rounded-full bg-gray-100">
										<div
											class="h-1 rounded-full"
											:class="['Completed', 'Approved'].includes(task.status) ? 'bg-green-500' : 'bg-blue-500'"
											:style="{ width: percent(task.progress) + '%' }"
										></div>
									</div>
									<span class="w-9 text-right text-xs text-gray-500">{{ percent(task.progress) }}%</span>
								</div>

								<a
									v-if="task.attachment"
									:href="task.attachment"
									target="_blank"
									rel="noopener noreferrer"
									class="flex items-center gap-1 text-xs text-blue-600"
								>
									<FeatherIcon name="paperclip" class="h-3 w-3" />
									<span class="truncate">{{ fileName(task.attachment) }}</span>
								</a>
								<div v-if="task.employee_remarks" class="text-xs">
									<span class="text-gray-500">{{ __("Remarks") }}:</span>
									<span class="ml-1 whitespace-pre-line text-gray-700">{{ task.employee_remarks }}</span>
								</div>

								<!-- Employee: Start, then upload the work right here -> Completed -->
								<template v-if="!isReviewer">
									<button
										v-if="task.status === 'Assigned'"
										type="button"
										class="mt-1 w-full rounded-lg bg-blue-600 py-2 text-sm font-medium text-white disabled:opacity-50"
										:disabled="saving"
										@click="startTask(sheet, task)"
									>
										▶ {{ __("Start") }}
									</button>

									<div
										v-else-if="['In Progress', CORRECTION].includes(task.status)"
										class="mt-1 flex flex-col gap-2 rounded-lg border border-green-200 bg-green-50 p-3"
									>
										<p v-if="task.status === CORRECTION" class="text-xs font-medium text-red-700">
											{{ __("Correct it (see Messages) and upload again.") }}
										</p>
										<label class="text-sm font-medium text-green-900">
											⬆ {{ __("Upload your work") }}
											<span v-if="!task.attachment" class="text-red-500">*</span>
										</label>
										<input
											:key="draft(task).inputKey"
											type="file"
											class="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm"
											@change="draft(task).file = $event.target.files?.[0] || null"
										/>
										<p v-if="task.attachment && !draft(task).file" class="text-xs text-gray-600">
											{{ __("Uploaded: {0} - choose a file to replace it", [fileName(task.attachment)]) }}
										</p>
										<textarea
											v-model="draft(task).remarks"
											rows="2"
											class="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm"
											:placeholder="__('Remarks (optional)')"
										></textarea>
										<p v-if="draft(task).error" class="text-sm text-red-600">{{ draft(task).error }}</p>
										<button
											type="button"
											class="w-full rounded-lg bg-green-600 py-2.5 text-sm font-medium text-white disabled:opacity-50"
											:disabled="saving"
											@click="completeTask(sheet, task)"
										>
											{{ saving ? __("Saving...") : "✓ " + __("Submit & Complete") }}
										</button>

										<!-- optional: progress without completing -->
										<button
											v-if="!draft(task).showProgress"
											type="button"
											class="self-start text-xs font-medium text-gray-600 underline"
											@click="draft(task).showProgress = true"
										>
											{{ __("Not finished yet? Update progress") }}
										</button>
										<div v-else class="flex items-center gap-2">
											<input
												v-model.number="draft(task).progress"
												type="range"
												min="0"
												max="90"
												step="10"
												class="flex-1 accent-gray-900"
											/>
											<span class="w-9 text-right text-xs text-gray-600">{{ draft(task).progress }}%</span>
											<button
												type="button"
												class="rounded-lg border border-gray-300 bg-white px-3 py-1 text-xs font-medium disabled:opacity-50"
												:disabled="saving"
												@click="saveProgress(sheet, task)"
											>
												{{ __("Save") }}
											</button>
										</div>
									</div>

									<p v-else-if="task.status === 'Completed'" class="rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800">
										⏳ {{ __("Submitted - waiting for {0} to approve it.", [sheet.assigned_by_name || __("the assigner")]) }}
									</p>
									<p v-else-if="task.status === 'Approved'" class="rounded-lg bg-green-50 px-3 py-2 text-xs text-green-800">
										✓ {{ __("Approved by {0}. Done!", [sheet.assigned_by_name || __("the assigner")]) }}
									</p>
								</template>

								<!-- Assigner: review loop - Approve (final) or send back for rework, until approved -->
								<p v-if="isReviewer && task.status === 'Completed'" class="text-xs font-medium text-amber-700">
									⏳ {{ __("Submitted - review the work and approve it or send it back.") }}
								</p>
								<p v-if="isReviewer && ['Assigned', 'In Progress', CORRECTION].includes(task.status)" class="text-xs text-gray-500">
									{{ task.status === CORRECTION ? __("Waiting for the rework.") : __("Waiting for the employee to finish it.") }}
								</p>
								<div v-if="(task.can_approve || task.can_send_back) && sendBack?.row !== task.name && approve?.row !== task.name" class="mt-1 flex gap-2">
									<button
										v-if="task.can_approve"
										type="button"
										class="flex-1 rounded-lg bg-green-600 py-2 text-sm font-medium text-white"
										@click="approve = { row: task.name, note: '', error: '' }; sendBack = null"
									>
										✓ {{ __("Approve") }}
									</button>
									<button
										type="button"
										class="flex-1 rounded-lg border border-red-500 py-2 text-sm font-medium text-red-600"
										@click="sendBack = { row: task.name, reason: '', error: '' }; approve = null"
									>
										↩ {{ task.status === 'Approved' ? __("Reopen for rework") : __("Send back for rework") }}
									</button>
								</div>
								<div v-if="approve?.row === task.name" class="flex flex-col gap-2 rounded-lg bg-green-50 p-3">
									<label class="text-sm font-medium">{{ __("Approve this task?") }}</label>
									<textarea
										v-model="approve.note"
										rows="2"
										class="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm"
										:placeholder="__('Note to the employee (optional), e.g. Good work')"
									></textarea>
									<p v-if="approve.error" class="text-sm text-red-600">{{ approve.error }}</p>
									<div class="flex gap-2">
										<button type="button" class="flex-1 rounded-lg border border-gray-300 bg-white py-2 text-sm" @click="approve = null">
											{{ __("Cancel") }}
										</button>
										<button
											type="button"
											class="flex-1 rounded-lg bg-green-600 py-2 text-sm font-medium text-white disabled:opacity-50"
											:disabled="saving"
											@click="submitApprove(sheet, task)"
										>
											✓ {{ __("Approve") }}
										</button>
									</div>
								</div>
								<div v-if="sendBack?.row === task.name" class="flex flex-col gap-2 rounded-lg bg-red-50 p-3">
									<label class="text-sm font-medium">{{ __("What has to be redone?") }}</label>
									<textarea
										v-model="sendBack.reason"
										rows="3"
										class="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm"
										:placeholder="__('The employee will see this')"
									></textarea>
									<p v-if="sendBack.error" class="text-sm text-red-600">{{ sendBack.error }}</p>
									<div class="flex gap-2">
										<button type="button" class="flex-1 rounded-lg border border-gray-300 bg-white py-2 text-sm" @click="sendBack = null">
											{{ __("Cancel") }}
										</button>
										<button
											type="button"
											class="flex-1 rounded-lg bg-red-600 py-2 text-sm font-medium text-white disabled:opacity-50"
											:disabled="saving || !sendBack.reason.trim()"
											@click="submitSendBack(sheet, task)"
										>
											{{ __("Send back") }}
										</button>
									</div>
								</div>

								<!-- Conversation (employee <-> the person who assigned it) -->
								<button
									type="button"
									class="flex items-center gap-1 self-start text-xs font-medium text-blue-600"
									@click="toggleChat(task.name)"
								>
									<FeatherIcon name="message-circle" class="h-3.5 w-3.5" />
									{{ task.messages.length ? __("Messages ({0})", [task.messages.length]) : __("Message") }}
								</button>
								<div v-if="openChat === task.name" class="flex flex-col gap-2 rounded-lg bg-gray-50 p-3">
									<p v-if="!task.messages.length" class="text-xs text-gray-500">{{ __("No messages yet.") }}</p>
									<div
										v-for="(m, i) in task.messages"
										:key="i"
										class="max-w-[85%] rounded-lg p-2 text-sm"
										:class="[
											m.mine ? 'self-end bg-gray-900 text-white' : 'self-start bg-white shadow-sm',
											m.kind === 'Correction' ? 'border-2 border-red-400' : m.kind === 'Approval' ? 'border-2 border-green-500' : '',
										]"
									>
										<p class="text-xs" :class="m.mine ? 'text-gray-300' : 'text-gray-500'">
											{{ m.by }}<template v-if="m.kind === 'Correction'"> · {{ __("rework") }}</template><template v-if="m.kind === 'Approval'"> · ✓ {{ __("approved") }}</template> · {{ m.on }}
										</p>
										<p class="mt-0.5 whitespace-pre-line">{{ m.message }}</p>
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
											:disabled="saving || !chatText.trim()"
											@click="sendMessage(sheet, task)"
										>
											{{ __("Send") }}
										</button>
									</div>
									<p v-if="chatError" class="text-sm text-red-600">{{ chatError }}</p>
								</div>
							</div>

							<!-- Assigner: one more task on this sheet -->
							<template v-if="isReviewer">
								<button
									v-if="addForm?.sheet !== sheet.name"
									type="button"
									class="w-full rounded-lg border border-dashed border-gray-400 py-2 text-sm font-medium text-gray-700"
									@click="addForm = { sheet: sheet.name, ...emptyTask(), due_date: sheet.to_date, error: '' }"
								>
									+ {{ __("Add task") }}
								</button>
								<div v-else class="flex flex-col gap-2 rounded-lg bg-gray-50 p-3">
									<input
										v-model="addForm.task_title"
										type="text"
										maxlength="140"
										class="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm"
										:placeholder="__('What has to be done')"
									/>
									<div class="grid grid-cols-2 gap-2">
										<input v-model="addForm.due_date" type="date" class="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm" />
										<select v-model="addForm.priority" class="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm">
											<option v-for="p in PRIORITIES" :key="p" :value="p">{{ __(p) }}</option>
										</select>
									</div>
									<textarea
										v-model="addForm.description"
										rows="2"
										class="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm"
										:placeholder="__('Details (optional)')"
									></textarea>
									<p v-if="addForm.error" class="text-sm text-red-600">{{ addForm.error }}</p>
									<div class="flex gap-2">
										<button type="button" class="flex-1 rounded-lg border border-gray-300 bg-white py-2 text-sm" @click="addForm = null">
											{{ __("Cancel") }}
										</button>
										<button
											type="button"
											class="flex-1 rounded-lg bg-gray-900 py-2 text-sm font-medium text-white disabled:opacity-50"
											:disabled="saving || !addForm.task_title.trim()"
											@click="submitAddTask(sheet)"
										>
											{{ __("Add") }}
										</button>
									</div>
								</div>
							</template>
						</div>
					</div>
				</template>
			</div>
		</template>
	</BaseLayout>
</template>

<script setup>
import { computed, inject, onMounted, ref, watch } from "vue"
import { FeatherIcon } from "frappe-ui"

import BaseLayout from "@/components/BaseLayout.vue"

const __ = inject("$translate")
const props = defineProps({ id: { type: String, default: "" } }) // a sheet opened from a notification

const API = "/api/method/arown.employee_task"
const CORRECTION = "Correction Needed"
const PRIORITIES = ["Low", "Medium", "High", "Urgent"]
const STATUS_BORDER = {
	Assigned: "border-l-orange-500",
	"In Progress": "border-l-blue-500",
	Completed: "border-l-amber-500",
	Approved: "border-l-green-600",
	[CORRECTION]: "border-l-red-500",
	Cancelled: "border-l-gray-300",
}
const filterOptions = [
	{ value: "Open", label: __("Open") },
	{ value: "Completed", label: __("Completed") },
	{ value: "", label: __("All") },
]

const counts = ref({ my_open: 0, assigned_by_me: 0, can_assign: false, is_employee: true })
const mode = ref("mine")
const modes = computed(() => [
	...(counts.value.is_employee ? [{ value: "mine", label: __("My Tasks") }] : []),
	...(counts.value.can_assign || counts.value.assigned_by_me ? [{ value: "assigned", label: counts.value.to_review ? __("Assigned by me ({0} to review)", [counts.value.to_review]) : __("Assigned by me") }] : []),
])
const isReviewer = computed(() => mode.value === "assigned")

const sheets = ref([])
const filter = ref("Open")
const loading = ref(true)
const errorMessage = ref("")
const openSheets = ref(new Set())
const saving = ref(false)

const emptyText = computed(() =>
	isReviewer.value
		? __("No tasks here. Use Assign Tasks to give someone work.")
		: filter.value === "Completed"
			? __("No completed tasks yet.")
			: filter.value === "Open"
				? __("No open tasks. Well done!")
				: __("No tasks assigned to you.")
)

// ---------------------------------------------------------------- helpers
const csrfToken = () => window.frappe?.csrf_token || window.csrf_token || "fetch"

const getErrorMessage = (result, fallback) => {
	try {
		if (result?._server_messages) {
			const messages = JSON.parse(result._server_messages).map((m) => {
				const parsed = typeof m === "string" ? JSON.parse(m) : m
				return parsed.message || parsed
			})
			const text = messages.join(" ").replace(/<[^>]+>/g, "")
			if (text) return text
		}
	} catch (e) {
		// fall through
	}
	if (result?.exception) return String(result.exception).split(":").slice(1).join(":").trim() || fallback
	return fallback
}

const request = async (method, { params, body } = {}) => {
	const query = params ? "?" + new URLSearchParams(Object.entries(params).filter(([, v]) => v !== "" && v != null)) : ""
	const options = body
		? {
				method: "POST",
				headers: {
					Accept: "application/json",
					"X-Frappe-CSRF-Token": csrfToken(),
					...(body instanceof FormData ? {} : { "Content-Type": "application/json" }),
				},
				body: body instanceof FormData ? body : JSON.stringify(body),
		  }
		: { headers: { Accept: "application/json" } }
	const response = await fetch(`${API}.${method}${query}`, options)
	const result = await response.json().catch(() => ({}))
	if (!response.ok) throw new Error(getErrorMessage(result, __("Something went wrong.")))
	return result.message
}

const localDate = (offset = 0) => {
	const d = new Date()
	d.setDate(d.getDate() + offset)
	return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`
}
const formatDate = (date) => {
	if (!date) return ""
	const value = String(date)
	return new Date(value.includes("T") ? value : `${value}T00:00:00`).toLocaleDateString()
}
const periodText = (sheet) =>
	sheet.from_date === sheet.to_date
		? formatDate(sheet.from_date)
		: `${formatDate(sheet.from_date)} – ${formatDate(sheet.to_date)}`
const isOverdue = (task) =>
	task.due_date && !["Completed", "Cancelled"].includes(task.status) && String(task.due_date) < localDate()
const fileName = (url) => decodeURIComponent(String(url || "").split("/").pop())
const percent = (value) => Math.round(Number(value) || 0)
const statusClass = (status) =>
	({
		Completed: "bg-amber-100 text-amber-800",
		Approved: "bg-green-600 text-white",
		"Under Review": "bg-amber-100 text-amber-800",
		"In Progress": "bg-blue-100 text-blue-700",
		[CORRECTION]: "bg-red-100 text-red-700",
		Cancelled: "bg-gray-100 text-gray-500",
	})[status] || "bg-orange-100 text-orange-700"
// a sheet is Completed only when every task is approved
const sheetStatusClass = (status) => (status === "Completed" ? "bg-green-600 text-white" : statusClass(status))

const isOpen = (name) => openSheets.value.has(name)
const toggleSheet = (name) => {
	const next = new Set(openSheets.value)
	next.has(name) ? next.delete(name) : next.add(name)
	openSheets.value = next
}

// ---------------------------------------------------------------- loading
const loadCounts = async () => {
	try {
		counts.value = { ...counts.value, ...(await request("get_task_counts", { params: {} })) }
	} catch (e) {
		// tabs only
	}
	if (!modes.value.some((m) => m.value === mode.value) && modes.value.length) mode.value = modes.value[0].value
}

const loadTasks = async () => {
	loading.value = true
	errorMessage.value = ""
	try {
		sheets.value =
			(await request(isReviewer.value ? "get_assigned_by_me" : "get_my_tasks", { params: { status: filter.value } })) || []
		if (props.id && sheets.value.some((s) => s.name === props.id)) {
			openSheets.value = new Set([props.id])
		} else if (sheets.value.length && !sheets.value.some((s) => openSheets.value.has(s.name))) {
			openSheets.value = new Set([sheets.value[0].name]) // the newest sheet starts expanded
		}
	} catch (error) {
		errorMessage.value = error.message || __("Unable to load tasks.")
		sheets.value = []
	} finally {
		loading.value = false
	}
}

const resetPanels = () => {
	sendBack.value = approve.value = addForm.value = openChat.value = null
}
const setMode = (value) => {
	if (mode.value === value) return
	mode.value = value
	filter.value = "Open"
	assignForm.value = null
	resetPanels()
	loadTasks()
}
const setFilter = (value) => {
	if (filter.value === value) return
	filter.value = value
	resetPanels()
	loadTasks()
}

// ---------------------------------------------------------------- employee: start / upload + complete / progress
// one draft per task row: the file chosen, remarks, progress (the upload box is always open on In Progress tasks)
const drafts = ref({})
const draft = (task) => {
	if (!drafts.value[task.name]) {
		drafts.value[task.name] = {
			file: null,
			remarks: task.employee_remarks || "",
			progress: Math.min(percent(task.progress), 90),
			showProgress: false,
			error: "",
			inputKey: 0,
		}
	}
	return drafts.value[task.name]
}

const updateTask = async (sheet, task, { status, progress, remarks, file }) => {
	const form = new FormData()
	form.append("task", sheet.name)
	form.append("row", task.name)
	if (status) form.append("status", status)
	if (progress != null) form.append("progress", String(progress))
	if (remarks != null) form.append("employee_remarks", remarks)
	if (file) form.append("file", file, file.name)
	await request("update_task", { body: form })
}

const run = async (task, fn) => {
	const d = draft(task)
	d.error = ""
	saving.value = true
	try {
		await fn(d)
		delete drafts.value[task.name]
		await loadTasks()
	} catch (error) {
		d.error = error.message
	} finally {
		saving.value = false
	}
}

const startTask = async (sheet, task) => {
	saving.value = true
	errorMessage.value = ""
	try {
		await updateTask(sheet, task, { status: "In Progress" })
		await loadTasks()
	} catch (error) {
		errorMessage.value = error.message
	} finally {
		saving.value = false
	}
}

const completeTask = (sheet, task) => {
	const d = draft(task)
	if (!d.file && !task.attachment) {
		d.error = __("Choose the file of your work first.")
		return
	}
	return run(task, (d) => updateTask(sheet, task, { status: "Completed", remarks: d.remarks, file: d.file }))
}

const saveProgress = (sheet, task) =>
	run(task, (d) => updateTask(sheet, task, { status: task.status, progress: d.progress, remarks: d.remarks }))

// ---------------------------------------------------------------- assigner: assign / add task / send back
const assignForm = ref(null)
const emptyTask = () => ({ task_title: "", due_date: "", priority: "Medium", description: "" })

const openAssign = async () => {
	resetPanels()
	assignForm.value = {
		employees: [],
		loading: true,
		employee: "",
		title: "",
		from_date: localDate(),
		to_date: localDate(6),
		description: "",
		tasks: [emptyTask()],
		error: "",
	}
	try {
		assignForm.value.employees = await request("get_assignable_employees", { params: {} })
	} catch (error) {
		assignForm.value.error = error.message
	} finally {
		if (assignForm.value) assignForm.value.loading = false
	}
}
const setPeriod = (days) => {
	assignForm.value.from_date = localDate()
	assignForm.value.to_date = localDate(days)
}
const onFromChange = () => {
	const f = assignForm.value
	if (f.from_date && (!f.to_date || f.to_date < f.from_date)) f.to_date = f.from_date
}

const submitAssign = async () => {
	const f = assignForm.value
	f.error = ""
	const tasks = f.tasks.filter((t) => t.task_title.trim())
	if (!f.employee) return (f.error = __("Select the employee"))
	if (!f.from_date || !f.to_date) return (f.error = __("Set the From and To dates"))
	if (!tasks.length) return (f.error = __("Add at least one task"))
	saving.value = true
	try {
		await request("create_task_sheet", {
			body: {
				employee: f.employee,
				title: f.title,
				from_date: f.from_date,
				to_date: f.to_date,
				description: f.description,
				tasks: JSON.stringify(tasks),
			},
		})
		assignForm.value = null
		filter.value = "Open"
		await loadCounts()
		await loadTasks()
	} catch (error) {
		f.error = error.message
	} finally {
		saving.value = false
	}
}

const addForm = ref(null)
const submitAddTask = async (sheet) => {
	const f = addForm.value
	f.error = ""
	saving.value = true
	try {
		await request("add_task", {
			body: { task: sheet.name, task_title: f.task_title.trim(), description: f.description, due_date: f.due_date, priority: f.priority },
		})
		addForm.value = null
		await loadTasks()
	} catch (error) {
		f.error = error.message
	} finally {
		saving.value = false
	}
}

const approve = ref(null)
const submitApprove = async (sheet, task) => {
	saving.value = true
	approve.value.error = ""
	try {
		await request("approve_task", { body: { task: sheet.name, row: task.name, note: approve.value.note.trim() } })
		approve.value = null
		await loadCounts()
		await loadTasks()
	} catch (error) {
		approve.value.error = error.message
	} finally {
		saving.value = false
	}
}

const sendBack = ref(null)
const submitSendBack = async (sheet, task) => {
	saving.value = true
	sendBack.value.error = ""
	try {
		await request("send_back_task", { body: { task: sheet.name, row: task.name, reason: sendBack.value.reason.trim() } })
		sendBack.value = null
		openChat.value = task.name
		await loadTasks()
	} catch (error) {
		sendBack.value.error = error.message
	} finally {
		saving.value = false
	}
}

// ---------------------------------------------------------------- conversation
const openChat = ref(null)
const chatText = ref("")
const chatError = ref("")

const toggleChat = (row) => {
	openChat.value = openChat.value === row ? null : row
	chatText.value = ""
	chatError.value = ""
}
const sendMessage = async (sheet, task) => {
	saving.value = true
	chatError.value = ""
	try {
		await request("post_task_message", { body: { task: sheet.name, row: task.name, message: chatText.value.trim() } })
		chatText.value = ""
		await loadTasks()
	} catch (error) {
		chatError.value = error.message
	} finally {
		saving.value = false
	}
}

// ---------------------------------------------------------------- start
// opened from a notification: the employee's own sheet, else one they assigned (all statuses, so it is listed)
const start = async () => {
	await loadCounts()
	if (props.id) filter.value = ""
	await loadTasks()
	if (props.id && !sheets.value.some((s) => s.name === props.id) && modes.value.some((m) => m.value === "assigned")) {
		mode.value = "assigned"
		await loadTasks()
	}
}

watch(() => props.id, start)
onMounted(start)
</script>
