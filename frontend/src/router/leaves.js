const routes = [
	{
		name: "LeaveApplicationListView",
		path: "/leave-applications",
		component: () => import("@/views/leave/List.vue"),
	},
	{
		name: "LeaveApplicationFormView",
		path: "/leave-applications/new",
		component: () => import("@/views/leave/Form.vue"),
	},
	{
		name: "LeaveApplicationDetailView",
		path: "/leave-applications/:id",
		props: true,
		component: () => import("@/views/leave/Form.vue"),
	},
	// arown 4 Dec 2026: Compensatory Leave Request (comp off for a worked holiday)
	{
		name: "CompensatoryLeaveRequestListView",
		path: "/compensatory-leave-requests",
		component: () => import("@/views/leave/CompensatoryRequestList.vue"),
	},
	{
		name: "CompensatoryLeaveRequestFormView",
		path: "/compensatory-leave-requests/new",
		component: () => import("@/views/leave/CompensatoryRequestForm.vue"),
	},
	{
		name: "CompensatoryLeaveRequestDetailView",
		path: "/compensatory-leave-requests/:id",
		props: true,
		component: () => import("@/views/leave/CompensatoryRequestForm.vue"),
	},
]

export default routes
