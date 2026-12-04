import { createResource } from "frappe-ui"
import { employeeResource } from "./employee"

import dayjs from "@/utils/dayjs"

// Compensatory Leave Request (HRMS doctype, arown endpoints): comp off for a worked holiday / off day or extra working
// hours. Saving submits it to the employee's leave approvers (workflow like the leave); the last approval adds the
// Compensatory Off leave balance.
const API = "arown.compensatory_leave"

export const getWorkDates = (request) => {
	const from = dayjs(request.work_from_date).format("D MMM")
	const to = dayjs(request.work_end_date).format("D MMM")
	return from === to ? from : `${from} - ${to}`
}

export const getCompOffDays = (request) => {
	if (!(request.work_from_date && request.work_end_date)) return null
	const days = dayjs(request.work_end_date).diff(dayjs(request.work_from_date), "d") + 1
	return request.half_day ? days - 0.5 : days
}

export const getCompOffStatus = (request) =>
	request.docstatus === 2
		? "Cancelled"
		: request.workflow_state || (request.docstatus === 1 ? "Approved" : "Draft")

const transformRequests = (data) =>
	data.map((request) => {
		request.doctype = "Compensatory Leave Request"
		request.work_dates = getWorkDates(request)
		request.comp_off_days = getCompOffDays(request)
		request.comp_off_status = getCompOffStatus(request)
		return request
	})

export const myCompOffRequests = createResource({
	url: `${API}.get_compensatory_requests`,
	params: {
		employee: employeeResource.data.name,
		limit: 10,
	},
	auto: true,
	cache: "hrms:my_comp_off_requests",
	transform: transformRequests,
})

// other employees' requests waiting on this user at their own approval level
export const teamCompOffRequests = createResource({
	url: `${API}.get_compensatory_requests`,
	params: {
		employee: employeeResource.data.name,
		for_approval: 1,
		limit: 10,
	},
	auto: true,
	cache: "hrms:team_comp_off_requests",
	transform: transformRequests,
})

export const compensatoryLeaveTypes = createResource({
	url: `${API}.get_compensatory_leave_types`,
	auto: true,
	cache: "hrms:compensatory_leave_types",
})
