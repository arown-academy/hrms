// Update Personal Details (Quick Links) = arown_lms.api.my_details: the employee's own record, only the personal
// fields (the same list as the Admin Portal's My Profile > Edit my details); saved straight into the HRMS Employee.

const BASE = "/api/method/arown_lms.api.my_details."

function csrf() {
	return window.frappe?.csrf_token || window.csrf_token || "fetch"
}

function errorText(result, fallback) {
	if (result?._server_messages) {
		try {
			const messages = JSON.parse(result._server_messages).map((m) => JSON.parse(m).message)
			const text = messages.join("\n").replace(/<[^>]+>/g, "")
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

export async function getMyDetails() {
	return parse(await fetch(`${BASE}get_my_details`, { headers: { Accept: "application/json" } }))
}

export async function saveMyDetails(data) {
	return parse(
		await fetch(`${BASE}save_my_details`, {
			method: "POST",
			headers: { "Content-Type": "application/json", Accept: "application/json", "X-Frappe-CSRF-Token": csrf() },
			body: JSON.stringify({ data }),
		})
	)
}

export async function uploadMyFile(file) {
	const form = new FormData()
	form.append("file", file, file.name)
	return parse(
		await fetch(`${BASE}upload_my_file`, {
			method: "POST",
			headers: { Accept: "application/json", "X-Frappe-CSRF-Token": csrf() },
			body: form,
		})
	)
}

export function fileLink(fileUrl) {
	if (!fileUrl) return ""
	if (!fileUrl.startsWith("/private/")) return fileUrl
	return `${BASE}get_my_file?file_url=${encodeURIComponent(fileUrl)}`
}
