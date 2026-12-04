<template>
	<ion-page>
		<ListView
			doctype="Compensatory Leave Request"
			:pageTitle="__('Comp Off Requests')"
			:tabButtons="TAB_BUTTONS"
			:fields="FIELDS"
			:filterConfig="FILTER_CONFIG"
		/>
	</ion-page>
</template>

<script setup>
import { IonPage } from "@ionic/vue"
import ListView from "@/components/ListView.vue"
import { inject } from "vue"

const __ = inject("$translate")

const TAB_BUTTONS = ["My Requests", "Team Requests"] // __("My Requests"), __("Team Requests")
const FIELDS = [
	"name",
	"employee",
	"employee_name",
	"leave_type",
	"work_from_date",
	"work_end_date",
	"half_day",
	"reason",
	"docstatus",
]
const FILTER_CONFIG = [
	{ fieldname: "employee", fieldtype: "Link", label: __("Employee"), options: "Employee" },
	{ fieldname: "work_from_date", fieldtype: "Date", label: __("Work From Date") },
	{ fieldname: "work_end_date", fieldtype: "Date", label: __("Work End Date") },
]
</script>
