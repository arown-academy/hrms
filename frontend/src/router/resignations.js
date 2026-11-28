// Employee Resignation (arown). Route names follow <DocType without spaces>FormView / DetailView (ListView,
// Notifications)
const routes = [
	{
		name: "EmployeeResignationListView",
		path: "/resignations",
		component: () => import("@/views/resignation/List.vue"),
	},
	{
		name: "EmployeeResignationFormView",
		path: "/resignations/new",
		component: () => import("@/views/resignation/Form.vue"),
	},
	{
		name: "EmployeeResignationDetailView",
		path: "/resignations/:id",
		props: true,
		component: () => import("@/views/resignation/Form.vue"),
	},
]

export default routes
