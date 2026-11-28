<template>
	<ion-page>
		<ListView
			doctype="Employee Resignation"
			:pageTitle="__('Resignations')"
			:tabButtons="TAB_BUTTONS"
			:fields="RESIGNATION_FIELDS"
			:filterConfig="FILTER_CONFIG"
		/>
	</ion-page>
</template>

<script setup>
import { IonPage } from "@ionic/vue"
import { inject } from "vue"
import ListView from "@/components/ListView.vue"

const __ = inject("$translate")
const TAB_BUTTONS = ["My Requests", "Team Requests"] // __("My Requests"), __("Team Requests")
const RESIGNATION_FIELDS = [
	"name",
	"employee",
	"employee_name",
	"resignation_date",
	"expected_relieving_date",
	"relieving_date",
	"reason",
	"status",
	"docstatus",
]

const FILTER_CONFIG = [
	{
		fieldname: "status",
		fieldtype: "Select",
		label: __("Status"),
		options: ["Draft", "Pending Approval", "Approved", "Rejected", "Withdrawn"],
	},
	{
		fieldname: "employee",
		fieldtype: "Link",
		label: __("Employee"),
		options: "Employee",
	},
	{ fieldname: "resignation_date", fieldtype: "Date", label: __("Resignation Date") },
]
</script>
