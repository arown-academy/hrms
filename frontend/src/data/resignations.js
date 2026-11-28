import { createResource } from "frappe-ui"
import { employeeResource } from "./employee"

// Employee Resignation (arown); API arown.arown.doctype.employee_resignation.employee_resignation
const API = "arown.arown.doctype.employee_resignation.employee_resignation"

const transformRequestData = (data) => {
	return data.map((request) => {
		request.doctype = "Employee Resignation"
		return request
	})
}

export const myResignations = createResource({
	url: `${API}.get_resignations`,
	params: {
		employee: employeeResource.data.name,
		limit: 10,
	},
	auto: true,
	cache: "hrms:my_resignations",
	transform(data) {
		return transformRequestData(data)
	},
})

// resignations waiting on this user at their own level (Reporting Manager / HR)
export const teamResignations = createResource({
	url: `${API}.get_resignations`,
	params: {
		employee: employeeResource.data.name,
		approver_id: employeeResource.data.user_id,
		for_approval: 1,
		limit: 10,
	},
	auto: true,
	cache: "hrms:team_resignations",
	transform(data) {
		return transformRequestData(data)
	},
})
