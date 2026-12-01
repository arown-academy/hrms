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

// exit process (arown/exit_process.py): exit interview form + clearance progress (signing is done in desk)
routes.push(
	{
		name: "EmployeeExitInterviewFormView",
		path: "/exit-interview/new/:resignation",
		props: true,
		component: () => import("@/views/exit_interview/Form.vue"),
	},
	{
		name: "EmployeeExitInterviewDetailView",
		path: "/exit-interview/:id",
		props: true,
		component: () => import("@/views/exit_interview/Form.vue"),
	},
	{
		name: "EmployeeClearanceDetailView",
		path: "/clearance/:id",
		props: true,
		component: () => import("@/views/exit_interview/Clearance.vue"),
	}
)

export default routes
