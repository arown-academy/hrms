// import { createRouter, createWebHistory } from "@ionic/vue-router"
//
// import TabbedView from "@/views/TabbedView.vue"
// import attendanceRoutes from "./attendance"
// import leaveRoutes from "./leaves"
// import claimRoutes from "./claims"
// import employeeAdvanceRoutes from "./advances"
// import salarySlipRoutes from "./salary_slips"
//
// const routes = [
// 	{
// 		path: "/",
// 		redirect: "/home",
// 	},
// 	{
// 		path: "/",
// 		component: TabbedView,
// 		children: [
// 			{
// 				path: "",
// 				redirect: "/home",
// 			},
// 			{
// 				path: "/home",
// 				name: "Home",
// 				component: () => import("@/views/Home.vue"),
// 			},
// 			{
// 				path: "/dashboard/attendance",
// 				name: "AttendanceDashboard",
// 				component: () => import("@/views/attendance/Dashboard.vue"),
// 			},
// 			{
// 				path: "/dashboard/leaves",
// 				name: "LeavesDashboard",
// 				component: () => import("@/views/leave/Dashboard.vue"),
// 			},
// 			{
// 				path: "/dashboard/expense-claims",
// 				name: "ExpenseClaimsDashboard",
// 				component: () => import("@/views/expense_claim/Dashboard.vue"),
// 			},
// 			{
// 				path: "/dashboard/salary-slips",
// 				name: "SalarySlipsDashboard",
// 				component: () => import("@/views/salary_slip/Dashboard.vue"),
// 			},
// 		],
// 	},
// 	{
// 		path: "/login",
// 		name: "Login",
// 		component: () => import("@/views/Login.vue"),
// 	},
// 	{
// 		path: "/forgot-password",
// 		name: "ForgotPassword",
// 		component: () => import("@/views/ForgotPassword.vue"),
// 	},
// 	{
// 		path: "/profile",
// 		name: "Profile",
// 		component: () => import("@/views/Profile.vue"),
// 	},
// 	{
// 		path: "/notifications",
// 		name: "Notifications",
// 		component: () => import("@/views/Notifications.vue"),
// 	},
// 	{
// 		path: "/settings",
// 		name: "Settings",
// 		component: () => import("@/views/AppSettings.vue"),
// 	},
// 	{
// 		path: "/change-password",
// 		name: "ChangePassword",
// 		component: () => import("@/views/ChangePassword.vue"),
// 	},
// 	{
// 		path: "/invalid-employee",
// 		name: "InvalidEmployee",
// 		component: () => import("@/views/InvalidEmployee.vue"),
// 	},
// 	...attendanceRoutes,
// 	...leaveRoutes,
// 	...claimRoutes,
// 	...employeeAdvanceRoutes,
// 	...salarySlipRoutes,
// ]
//
// const router = createRouter({
// 	history: createWebHistory("/hrms"),
// 	routes,
// })
//
// export default router

import { createRouter, createWebHistory } from "@ionic/vue-router"

import TabbedView from "@/views/TabbedView.vue"
import attendanceRoutes from "./attendance"
import leaveRoutes from "./leaves"
import claimRoutes from "./claims"
import employeeAdvanceRoutes from "./advances"
import salarySlipRoutes from "./salary_slips"
import resignationRoutes from "./resignations"

const routes = [
	{
		path: "/",
		redirect: "/home",
	},
	{
		path: "/",
		component: TabbedView,
		children: [
			{
				path: "",
				redirect: "/home",
			},
			{
				path: "/home",
				name: "Home",
				component: () => import("@/views/Home.vue"),
			},
			{
				path: "/dashboard/attendance",
				name: "AttendanceDashboard",
				component: () => import("@/views/attendance/Dashboard.vue"),
			},
			{
				path: "/dashboard/leaves",
				name: "LeavesDashboard",
				component: () => import("@/views/leave/Dashboard.vue"),
			},
			{
				path: "/dashboard/expense-claims",
				name: "ExpenseClaimsDashboard",
				component: () => import("@/views/expense_claim/Dashboard.vue"),
			},
			{
				path: "/dashboard/salary-slips",
				name: "SalarySlipsDashboard",
				component: () => import("@/views/salary_slip/Dashboard.vue"),
			},
			{
				// My Tasks = Task Assignments (arown app, 21 Nov 2026); the old weekly Employee Task screen stays only for
				// its old notifications (/employee-task/:id)
				path: "/dashboard/employee-tasks",
				name: "EmployeeTasksDashboard",
				component: () => import("@/views/task_assignment/TaskList.vue"),
			},
			{
				// name used by the Notifications page: <DocType without spaces>DetailView
				path: "/task-assignment/:id",
				name: "TaskAssignmentDetailView",
				component: () => import("@/views/task_assignment/TaskDetail.vue"),
				props: true,
			},
			{
				// a task sheet from a notification (name = <DocType without spaces>DetailView, see Notifications.vue)
				path: "/employee-task/:id",
				name: "EmployeeTaskDetailView",
				component: () => import("@/views/task_assignment/FromEmployeeTask.vue"),
				props: true,
			},
			// Complaints / Feedback = Support Tickets of the Arown LMS support desk (views/support)
			{
				path: "/dashboard/employee-feedback",
				name: "EmployeeFeedbackDashboard",
				component: () => import("@/views/support/Tickets.vue"),
				props: { kind: "feedback" },
			},
			{
				path: "/dashboard/employee-complaint",
				name: "EmployeeComplaintDashboard",
				component: () => import("@/views/support/Tickets.vue"),
				props: { kind: "complaint" },
			},
			{
				// name used by the Notifications page: <DocType without spaces>DetailView
				path: "/support-ticket/:id",
				name: "SupportTicketDetailView",
				component: () => import("@/views/support/TicketDetail.vue"),
				props: true,
			},
		{
			path: "/dashboard/stationery-request",
			name: "StationeryRequestDashboard",
			component: () =>
				import("@/views/stationery/StationeryRequest.vue"),
		},
		{
			// a request opened from a notification (name = <DocType without spaces>DetailView, see Notifications.vue)
			path: "/stationery-request/:id",
			name: "StationeryRequestDetailView",
			component: () =>
				import("@/views/stationery/StationeryRequest.vue"),
			props: true,
		},
		],
	},
	{
		path: "/login",
		name: "Login",
		component: () => import("@/views/Login.vue"),
	},
	{
		path: "/forgot-password",
		name: "ForgotPassword",
		component: () => import("@/views/ForgotPassword.vue"),
	},
	{
		path: "/profile",
		name: "Profile",
		component: () => import("@/views/Profile.vue"),
	},
	{
		path: "/notifications",
		name: "Notifications",
		component: () => import("@/views/Notifications.vue"),
	},
	{
		path: "/settings",
		name: "Settings",
		component: () => import("@/views/AppSettings.vue"),
	},
	{
		path: "/change-password",
		name: "ChangePassword",
		component: () => import("@/views/ChangePassword.vue"),
	},
	{
		path: "/invalid-employee",
		name: "InvalidEmployee",
		component: () => import("@/views/InvalidEmployee.vue"),
	},
	...attendanceRoutes,
	...leaveRoutes,
	...claimRoutes,
	...employeeAdvanceRoutes,
	...salarySlipRoutes,
	...resignationRoutes,
]

const router = createRouter({
	history: createWebHistory("/hrms"),
	routes,
})

export default router
