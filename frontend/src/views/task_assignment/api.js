// Task Assignment (arown app, arown/task_assignment.py): tasks someone gives an employee, the review loop and the chat.

const BASE = "/api/method/arown.task_assignment."

function csrf() {
	return window.frappe?.csrf_token || window.csrf_token || "fetch"
}

function errorText(result, fallback) {
	if (result?._server_messages) {
		try {
			const text = JSON.parse(result._server_messages)
				.map((m) => JSON.parse(m).message)
				.join("\n")
				.replace(/<[^>]+>/g, "")
			if (text) return text
		} catch (e) {
			/* fall through */
		}
	}
	return (result?.exception || result?.message || fallback || "Something went wrong").toString().replace(/<[^>]+>/g, "")
}

async function parse(response) {
	const result = await response.json().catch(() => ({}))
	if (!response.ok) throw new Error(errorText(result, response.statusText))
	return result.message
}

export async function get(method, params = {}) {
	const query = new URLSearchParams(Object.entries(params).filter(([, v]) => v !== undefined && v !== null && v !== ""))
	return parse(await fetch(`${BASE}${method}?${query}`, { headers: { Accept: "application/json" } }))
}

export async function post(method, params = {}) {
	return parse(
		await fetch(`${BASE}${method}`, {
			method: "POST",
			headers: { "Content-Type": "application/json", Accept: "application/json", "X-Frappe-CSRF-Token": csrf() },
			body: JSON.stringify(params),
		})
	)
}

// multipart (a file with the call)
export async function postForm(method, params = {}, file = null) {
	const form = new FormData()
	for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== null) form.append(k, v)
	if (file) form.append("file", file, file.name)
	return parse(
		await fetch(`${BASE}${method}`, {
			method: "POST",
			headers: { Accept: "application/json", "X-Frappe-CSRF-Token": csrf() },
			body: form,
		})
	)
}

// the same calls as the Admin Portal's Give Tasks (6 Dec 2026, user: "make both same"): arown_lms.api.tasks -
// assignees (yourself + the people you manage, everyone for HR / super admin), periods (quarters / weeks / categories),
// assign (team check, attachment, people working together)
export async function lms(method, params = {}) {
	return parse(
		await fetch(`/api/method/arown_lms.api.tasks.${method}`, {
			method: "POST",
			headers: { "Content-Type": "application/json", Accept: "application/json", "X-Frappe-CSRF-Token": csrf() },
			body: JSON.stringify(params),
		})
	)
}

// a private file the server then attaches (create_task / add_task reference files, assign attachment) -> file_url
export async function uploadFile(file) {
	const form = new FormData()
	form.append("file", file, file.name)
	form.append("is_private", "1")
	const result = await parse(
		await fetch("/api/method/upload_file", {
			method: "POST",
			headers: { Accept: "application/json", "X-Frappe-CSRF-Token": csrf() },
			body: form,
		})
	)
	return result.file_url
}

// one colour per status: pill + the strip on the left of a card
export const STATUS_CLASS = {
	Open: "bg-orange-500 text-white",
	"In Progress": "bg-blue-600 text-white",
	"Under Review": "bg-amber-500 text-white",
	Reopened: "bg-red-600 text-white",
	Completed: "bg-green-600 text-white",
	Cancelled: "bg-gray-400 text-white",
}
export const STATUS_BORDER = {
	Open: "border-orange-500",
	"In Progress": "border-blue-600",
	"Under Review": "border-amber-500",
	Reopened: "border-red-600",
	Completed: "border-green-600",
	Cancelled: "border-gray-300",
}
export const PRIORITIES = ["Low", "Medium", "High", "Urgent"]
export const CATEGORIES = ["General", "Marketing", "Sales", "Academics", "Placement", "HR", "IT", "Maintenance Management", "Accounts", "Other"]

export function localDate(offset = 0) {
	const d = new Date()
	d.setDate(d.getDate() + offset)
	return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`
}

export function formatDate(value) {
	if (!value) return ""
	return new Date(`${String(value).slice(0, 10)}T00:00:00`).toLocaleDateString(undefined, { day: "numeric", month: "short" })
}

export function period(t) {
	return t.from_date === t.to_date ? formatDate(t.from_date) : `${formatDate(t.from_date)} – ${formatDate(t.to_date)}`
}

export function fileName(url) {
	return decodeURIComponent(String(url || "").split("/").pop())
}
