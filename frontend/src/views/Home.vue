<template>
	<BaseLayout>
		<template #body>
			<div class="flex flex-col items-center my-7 p-4 gap-7">
				<CheckInPanel />

				<QuickLinks
					:items="quickLinks"
					:title="__('Quick Links')"
				/>

				<RequestPanel />
			</div>
		</template>
	</BaseLayout>
</template>

<script setup>
import { inject, markRaw } from "vue"

import CheckInPanel from "@/components/CheckInPanel.vue"
import QuickLinks from "@/components/QuickLinks.vue"
import BaseLayout from "@/components/BaseLayout.vue"
import RequestPanel from "@/components/RequestPanel.vue"

import AttendanceIcon from "@/components/icons/AttendanceIcon.vue"
import ShiftIcon from "@/components/icons/ShiftIcon.vue"
import LeaveIcon from "@/components/icons/LeaveIcon.vue"
import ExpenseIcon from "@/components/icons/ExpenseIcon.vue"
import EmployeeAdvanceIcon from "@/components/icons/EmployeeAdvanceIcon.vue"
import SalaryIcon from "@/components/icons/SalaryIcon.vue"
import ResignationIcon from "@/components/icons/ResignationIcon.vue"
import ProfileIcon from "@/components/icons/ProfileIcon.vue"

const __ = inject("$translate")

const quickLinks = [
	// warnings given to me / to the people who report to me
	{
		icon: markRaw(ProfileIcon),
		title: __("Warnings"),
		route: "Warnings",
	},

	// the employee's own contact / address / emergency / personal / document details -> HRMS Employee
	{
		icon: markRaw(ProfileIcon),
		title: __("Update Personal Details"),
		route: "MyPersonalDetails",
	},

	{
		icon: markRaw(AttendanceIcon),
		title: __("Request Attendance"),
		route: "AttendanceRequestFormView",
	},

	{
		icon: markRaw(ShiftIcon),
		title: __("Request a Shift"),
		route: "ShiftRequestFormView",
	},

	{
		icon: markRaw(LeaveIcon),
		title: __("Request Leave"),
		route: "LeaveApplicationFormView",
	},

	// an expense = Expense Request (approved first) -> Expense Claim made from it
	{
		icon: markRaw(ExpenseIcon),
		title: __("Request an Expense"),
		route: "ExpenseRequestFormView",
	},

	{
		icon: markRaw(ExpenseIcon),
		title: __("Claim an Expense"),
		route: "ExpenseClaimsDashboard",
	},

	{
		icon: markRaw(EmployeeAdvanceIcon),
		title: __("Request Salary Advance"),
		route: "EmployeeAdvanceFormView",
	},

	{
		icon: markRaw(SalaryIcon),
		title: __("View Salary Slips"),
		route: "SalarySlipsDashboard",
	},

	{
		icon: markRaw(AttendanceIcon),
		title: __("My Tasks"),
		route: "EmployeeTasksDashboard",
	},

	{
		icon: markRaw(SalaryIcon),
		title: __("Feedback"),
		route: "EmployeeFeedbackDashboard",
	},

	{
		icon: markRaw(SalaryIcon),
		title: __("Complaints"),
		route: "EmployeeComplaintDashboard",
	},
	{
	icon: markRaw(SalaryIcon),
	title: __("Stationery Request"),
	route: "StationeryRequestDashboard",
},

	// opens the employee's resignation in progress instead, if there is one
	{
		icon: markRaw(ResignationIcon),
		title: __("Resignation"),
		route: "EmployeeResignationFormView",
	},
]
</script>
