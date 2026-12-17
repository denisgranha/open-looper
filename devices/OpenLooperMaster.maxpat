{
	"patcher": {
		"fileversion": 1,
		"appversion": {
			"major": 9,
			"minor": 0,
			"revision": 0,
			"architecture": "x64",
			"modernui": 1
		},
		"classnamespace": "box",
		"rect": [
			100,
			100,
			900,
			600
		],
		"openinpresentation": 1,
		"devicewidth": 632,
		"boxes": [
			{
				"box": {
					"id": "obj-1",
					"maxclass": "newobj",
					"numinlets": 2,
					"numoutlets": 2,
					"patching_rect": [
						20,
						20,
						220,
						22
					],
					"text": "plugin~",
					"outlettype": [
						"",
						""
					]
				}
			},
			{
				"box": {
					"id": "obj-2",
					"maxclass": "newobj",
					"numinlets": 2,
					"numoutlets": 0,
					"patching_rect": [
						280,
						20,
						220,
						22
					],
					"text": "plugout~",
					"outlettype": []
				}
			},
			{
				"box": {
					"id": "obj-3",
					"maxclass": "newobj",
					"numinlets": 1,
					"numoutlets": 2,
					"patching_rect": [
						540,
						20,
						220,
						22
					],
					"text": "v8 ol_master.js",
					"outlettype": [
						"",
						""
					]
				}
			},
			{
				"box": {
					"id": "obj-4",
					"maxclass": "newobj",
					"numinlets": 0,
					"numoutlets": 1,
					"patching_rect": [
						20,
						60,
						220,
						22
					],
					"text": "receive ol_to_master",
					"outlettype": [
						""
					]
				}
			},
			{
				"box": {
					"id": "obj-5",
					"maxclass": "newobj",
					"numinlets": 1,
					"numoutlets": 0,
					"patching_rect": [
						280,
						60,
						220,
						22
					],
					"text": "send ol_to_tracks",
					"outlettype": []
				}
			},
			{
				"box": {
					"id": "obj-6",
					"maxclass": "newobj",
					"numinlets": 1,
					"numoutlets": 3,
					"patching_rect": [
						540,
						60,
						220,
						22
					],
					"text": "live.thisdevice",
					"outlettype": [
						"",
						"",
						""
					]
				}
			},
			{
				"box": {
					"id": "obj-7",
					"maxclass": "newobj",
					"numinlets": 1,
					"numoutlets": 2,
					"patching_rect": [
						20,
						100,
						220,
						22
					],
					"text": "t b b",
					"outlettype": [
						"",
						""
					]
				}
			},
			{
				"box": {
					"id": "obj-8",
					"maxclass": "message",
					"numinlets": 2,
					"numoutlets": 1,
					"patching_rect": [
						280,
						100,
						220,
						22
					],
					"text": "init",
					"outlettype": [
						""
					]
				}
			},
			{
				"box": {
					"id": "obj-9",
					"maxclass": "message",
					"numinlets": 2,
					"numoutlets": 1,
					"patching_rect": [
						540,
						100,
						220,
						22
					],
					"text": "1",
					"outlettype": [
						""
					]
				}
			},
			{
				"box": {
					"id": "obj-10",
					"maxclass": "newobj",
					"numinlets": 2,
					"numoutlets": 1,
					"patching_rect": [
						20,
						140,
						220,
						22
					],
					"text": "metro 20",
					"outlettype": [
						""
					]
				}
			},
			{
				"box": {
					"id": "obj-11",
					"maxclass": "message",
					"numinlets": 2,
					"numoutlets": 1,
					"patching_rect": [
						280,
						140,
						220,
						22
					],
					"text": "tick",
					"outlettype": [
						""
					]
				}
			},
			{
				"box": {
					"id": "obj-12",
					"maxclass": "message",
					"numinlets": 2,
					"numoutlets": 1,
					"patching_rect": [
						540,
						140,
						220,
						22
					],
					"text": "Loading...",
					"outlettype": [
						""
					],
					"presentation": 1,
					"presentation_rect": [
						8,
						8,
						224,
						22
					]
				}
			},
			{
				"box": {
					"id": "obj-13",
					"maxclass": "live.comment",
					"numinlets": 1,
					"numoutlets": 0,
					"patching_rect": [
						20,
						180,
						220,
						22
					],
					"text": "PLAY ALL",
					"presentation": 1,
					"presentation_rect": [
						8,
						36,
						60,
						18
					]
				}
			},
			{
				"box": {
					"id": "obj-14",
					"maxclass": "panel",
					"numinlets": 1,
					"numoutlets": 0,
					"patching_rect": [
						280,
						180,
						220,
						22
					],
					"shape": 2,
					"rounded": 0,
					"border": 0,
					"shadow": 0,
					"ignoreclick": 1,
					"bgfillcolor": [
						0.36,
						0.8,
						0.4,
						1
					],
					"bgfillcolor_type": "color",
					"bgfillcolor_color": [
						0.36,
						0.8,
						0.4,
						1
					],
					"horizontal_direction": 0,
					"vertical_direction": 1,
					"presentation": 1,
					"presentation_rect": [
						20,
						66,
						16,
						16
					]
				}
			},
			{
				"box": {
					"id": "obj-15",
					"maxclass": "live.text",
					"numinlets": 1,
					"numoutlets": 2,
					"patching_rect": [
						540,
						180,
						220,
						22
					],
					"varname": "playall",
					"text": "",
					"texton": "",
					"mode": 0,
					"bgcolor": [
						0,
						0,
						0,
						0
					],
					"activebgcolor": [
						0,
						0,
						0,
						0
					],
					"bgoncolor": [
						0,
						0,
						0,
						0
					],
					"activebgoncolor": [
						0,
						0,
						0,
						0
					],
					"bordercolor": [
						0,
						0,
						0,
						0
					],
					"focusbordercolor": [
						0,
						0,
						0,
						0
					],
					"outlettype": [
						"",
						""
					],
					"parameter_enable": 1,
					"saved_attribute_attributes": {
						"valueof": {
							"parameter_longname": "Play All",
							"parameter_shortname": "Play All",
							"parameter_type": 2,
							"parameter_enum": [
								"off",
								"on"
							]
						}
					},
					"presentation": 1,
					"presentation_rect": [
						8,
						54,
						40,
						40
					]
				}
			},
			{
				"box": {
					"id": "obj-16",
					"maxclass": "message",
					"numinlets": 2,
					"numoutlets": 1,
					"patching_rect": [
						20,
						220,
						220,
						22
					],
					"text": "playall",
					"outlettype": [
						""
					]
				}
			},
			{
				"box": {
					"id": "obj-17",
					"maxclass": "newobj",
					"numinlets": 2,
					"numoutlets": 2,
					"patching_rect": [
						280,
						220,
						220,
						22
					],
					"text": "route bang",
					"outlettype": [
						"",
						""
					]
				}
			},
			{
				"box": {
					"id": "obj-18",
					"maxclass": "newobj",
					"numinlets": 2,
					"numoutlets": 2,
					"patching_rect": [
						540,
						220,
						220,
						22
					],
					"text": "sel 0",
					"outlettype": [
						"",
						""
					]
				}
			},
			{
				"box": {
					"id": "obj-19",
					"maxclass": "newobj",
					"numinlets": 1,
					"numoutlets": 2,
					"patching_rect": [
						20,
						260,
						220,
						22
					],
					"text": "t b b",
					"outlettype": [
						"",
						""
					]
				}
			},
			{
				"box": {
					"id": "obj-20",
					"maxclass": "newobj",
					"numinlets": 2,
					"numoutlets": 1,
					"patching_rect": [
						280,
						260,
						220,
						22
					],
					"text": "delay 150",
					"outlettype": [
						""
					]
				}
			},
			{
				"box": {
					"id": "obj-21",
					"maxclass": "message",
					"numinlets": 2,
					"numoutlets": 1,
					"patching_rect": [
						540,
						260,
						220,
						22
					],
					"text": "bgfillcolor 0.712 0.91 0.73 1",
					"outlettype": [
						""
					]
				}
			},
			{
				"box": {
					"id": "obj-22",
					"maxclass": "message",
					"numinlets": 2,
					"numoutlets": 1,
					"patching_rect": [
						20,
						300,
						220,
						22
					],
					"text": "bgfillcolor 0.36 0.8 0.4 1",
					"outlettype": [
						""
					]
				}
			},
			{
				"box": {
					"id": "obj-23",
					"maxclass": "live.comment",
					"numinlets": 1,
					"numoutlets": 0,
					"patching_rect": [
						280,
						300,
						220,
						22
					],
					"text": "STOP ALL",
					"presentation": 1,
					"presentation_rect": [
						68,
						36,
						60,
						18
					]
				}
			},
			{
				"box": {
					"id": "obj-24",
					"maxclass": "panel",
					"numinlets": 1,
					"numoutlets": 0,
					"patching_rect": [
						540,
						300,
						220,
						22
					],
					"shape": 0,
					"rounded": 0,
					"border": 0,
					"shadow": 0,
					"ignoreclick": 1,
					"bgfillcolor": [
						0.85,
						0.85,
						0.85,
						1
					],
					"bgfillcolor_type": "color",
					"bgfillcolor_color": [
						0.85,
						0.85,
						0.85,
						1
					],
					"presentation": 1,
					"presentation_rect": [
						81,
						67,
						14,
						14
					]
				}
			},
			{
				"box": {
					"id": "obj-25",
					"maxclass": "live.text",
					"numinlets": 1,
					"numoutlets": 2,
					"patching_rect": [
						20,
						340,
						220,
						22
					],
					"varname": "stopall",
					"text": "",
					"texton": "",
					"mode": 0,
					"bgcolor": [
						0,
						0,
						0,
						0
					],
					"activebgcolor": [
						0,
						0,
						0,
						0
					],
					"bgoncolor": [
						0,
						0,
						0,
						0
					],
					"activebgoncolor": [
						0,
						0,
						0,
						0
					],
					"bordercolor": [
						0,
						0,
						0,
						0
					],
					"focusbordercolor": [
						0,
						0,
						0,
						0
					],
					"outlettype": [
						"",
						""
					],
					"parameter_enable": 1,
					"saved_attribute_attributes": {
						"valueof": {
							"parameter_longname": "Stop All",
							"parameter_shortname": "Stop All",
							"parameter_type": 2,
							"parameter_enum": [
								"off",
								"on"
							]
						}
					},
					"presentation": 1,
					"presentation_rect": [
						68,
						54,
						40,
						40
					]
				}
			},
			{
				"box": {
					"id": "obj-26",
					"maxclass": "message",
					"numinlets": 2,
					"numoutlets": 1,
					"patching_rect": [
						280,
						340,
						220,
						22
					],
					"text": "stopall",
					"outlettype": [
						""
					]
				}
			},
			{
				"box": {
					"id": "obj-27",
					"maxclass": "newobj",
					"numinlets": 2,
					"numoutlets": 2,
					"patching_rect": [
						540,
						340,
						220,
						22
					],
					"text": "route bang",
					"outlettype": [
						"",
						""
					]
				}
			},
			{
				"box": {
					"id": "obj-28",
					"maxclass": "newobj",
					"numinlets": 2,
					"numoutlets": 2,
					"patching_rect": [
						20,
						380,
						220,
						22
					],
					"text": "sel 0",
					"outlettype": [
						"",
						""
					]
				}
			},
			{
				"box": {
					"id": "obj-29",
					"maxclass": "newobj",
					"numinlets": 1,
					"numoutlets": 2,
					"patching_rect": [
						280,
						380,
						220,
						22
					],
					"text": "t b b",
					"outlettype": [
						"",
						""
					]
				}
			},
			{
				"box": {
					"id": "obj-30",
					"maxclass": "newobj",
					"numinlets": 2,
					"numoutlets": 1,
					"patching_rect": [
						540,
						380,
						220,
						22
					],
					"text": "delay 150",
					"outlettype": [
						""
					]
				}
			},
			{
				"box": {
					"id": "obj-31",
					"maxclass": "message",
					"numinlets": 2,
					"numoutlets": 1,
					"patching_rect": [
						20,
						420,
						220,
						22
					],
					"text": "bgfillcolor 0.933 0.933 0.933 1",
					"outlettype": [
						""
					]
				}
			},
			{
				"box": {
					"id": "obj-32",
					"maxclass": "message",
					"numinlets": 2,
					"numoutlets": 1,
					"patching_rect": [
						280,
						420,
						220,
						22
					],
					"text": "bgfillcolor 0.85 0.85 0.85 1",
					"outlettype": [
						""
					]
				}
			},
			{
				"box": {
					"id": "obj-33",
					"maxclass": "live.toggle",
					"numinlets": 1,
					"numoutlets": 1,
					"patching_rect": [
						540,
						420,
						220,
						22
					],
					"varname": "disarmafterrecord",
					"outlettype": [
						""
					],
					"parameter_enable": 1,
					"saved_attribute_attributes": {
						"valueof": {
							"parameter_longname": "Disarm After Rec",
							"parameter_shortname": "Disarm After Rec",
							"parameter_type": 2,
							"parameter_enum": [
								"off",
								"on"
							],
							"parameter_initial_enable": 1,
							"parameter_initial": [
								1
							]
						}
					},
					"presentation": 1,
					"presentation_rect": [
						8,
						104,
						18,
						18
					]
				}
			},
			{
				"box": {
					"id": "obj-34",
					"maxclass": "newobj",
					"numinlets": 1,
					"numoutlets": 1,
					"patching_rect": [
						20,
						460,
						220,
						22
					],
					"text": "prepend disarmafterrecord",
					"outlettype": [
						""
					]
				}
			},
			{
				"box": {
					"id": "obj-35",
					"maxclass": "live.comment",
					"numinlets": 1,
					"numoutlets": 0,
					"patching_rect": [
						280,
						460,
						220,
						22
					],
					"text": "Disarm after rec",
					"presentation": 1,
					"presentation_rect": [
						28,
						103,
						120,
						18
					]
				}
			},
			{
				"box": {
					"id": "obj-36",
					"maxclass": "live.comment",
					"numinlets": 1,
					"numoutlets": 0,
					"patching_rect": [
						540,
						460,
						220,
						22
					],
					"text": "MIDI rec quantize",
					"presentation": 1,
					"presentation_rect": [
						8,
						128,
						100,
						18
					]
				}
			},
			{
				"box": {
					"id": "obj-37",
					"maxclass": "live.menu",
					"numinlets": 1,
					"numoutlets": 3,
					"patching_rect": [
						20,
						500,
						220,
						22
					],
					"varname": "midiquant",
					"outlettype": [
						"",
						"",
						"float"
					],
					"parameter_enable": 1,
					"saved_attribute_attributes": {
						"valueof": {
							"parameter_longname": "MIDI Rec Quantize",
							"parameter_shortname": "MIDI Rec Quantize",
							"parameter_type": 2,
							"parameter_enum": [
								"None",
								"1/4",
								"1/8",
								"1/8T",
								"1/8+1/8T",
								"1/16",
								"1/16T",
								"1/16+1/16T",
								"1/32"
							],
							"parameter_initial_enable": 1,
							"parameter_initial": [
								0
							]
						}
					},
					"presentation": 1,
					"presentation_rect": [
						110,
						128,
						110,
						18
					]
				}
			},
			{
				"box": {
					"id": "obj-38",
					"maxclass": "newobj",
					"numinlets": 1,
					"numoutlets": 1,
					"patching_rect": [
						280,
						500,
						220,
						22
					],
					"text": "prepend midiquant",
					"outlettype": [
						""
					]
				}
			},
			{
				"box": {
					"id": "obj-39",
					"maxclass": "comment",
					"numinlets": 1,
					"numoutlets": 0,
					"patching_rect": [
						540,
						500,
						220,
						22
					],
					"text": "Track",
					"fontsize": 10,
					"fontface": 1,
					"presentation": 1,
					"presentation_rect": [
						244,
						8,
						104,
						16
					]
				}
			},
			{
				"box": {
					"id": "obj-40",
					"maxclass": "comment",
					"numinlets": 1,
					"numoutlets": 0,
					"patching_rect": [
						20,
						540,
						220,
						22
					],
					"text": "",
					"fontsize": 10,
					"varname": "overview_0_0",
					"presentation": 1,
					"presentation_rect": [
						244,
						24,
						104,
						16
					]
				}
			},
			{
				"box": {
					"id": "obj-41",
					"maxclass": "comment",
					"numinlets": 1,
					"numoutlets": 0,
					"patching_rect": [
						280,
						540,
						220,
						22
					],
					"text": "",
					"fontsize": 10,
					"varname": "overview_1_0",
					"presentation": 1,
					"presentation_rect": [
						244,
						40,
						104,
						16
					]
				}
			},
			{
				"box": {
					"id": "obj-42",
					"maxclass": "comment",
					"numinlets": 1,
					"numoutlets": 0,
					"patching_rect": [
						540,
						540,
						220,
						22
					],
					"text": "",
					"fontsize": 10,
					"varname": "overview_2_0",
					"presentation": 1,
					"presentation_rect": [
						244,
						56,
						104,
						16
					]
				}
			},
			{
				"box": {
					"id": "obj-43",
					"maxclass": "comment",
					"numinlets": 1,
					"numoutlets": 0,
					"patching_rect": [
						20,
						580,
						220,
						22
					],
					"text": "",
					"fontsize": 10,
					"varname": "overview_3_0",
					"presentation": 1,
					"presentation_rect": [
						244,
						72,
						104,
						16
					]
				}
			},
			{
				"box": {
					"id": "obj-44",
					"maxclass": "comment",
					"numinlets": 1,
					"numoutlets": 0,
					"patching_rect": [
						280,
						580,
						220,
						22
					],
					"text": "",
					"fontsize": 10,
					"varname": "overview_4_0",
					"presentation": 1,
					"presentation_rect": [
						244,
						88,
						104,
						16
					]
				}
			},
			{
				"box": {
					"id": "obj-45",
					"maxclass": "comment",
					"numinlets": 1,
					"numoutlets": 0,
					"patching_rect": [
						540,
						580,
						220,
						22
					],
					"text": "",
					"fontsize": 10,
					"varname": "overview_5_0",
					"presentation": 1,
					"presentation_rect": [
						244,
						104,
						104,
						16
					]
				}
			},
			{
				"box": {
					"id": "obj-46",
					"maxclass": "comment",
					"numinlets": 1,
					"numoutlets": 0,
					"patching_rect": [
						20,
						620,
						220,
						22
					],
					"text": "",
					"fontsize": 10,
					"varname": "overview_6_0",
					"presentation": 1,
					"presentation_rect": [
						244,
						120,
						104,
						16
					]
				}
			},
			{
				"box": {
					"id": "obj-47",
					"maxclass": "comment",
					"numinlets": 1,
					"numoutlets": 0,
					"patching_rect": [
						280,
						620,
						220,
						22
					],
					"text": "",
					"fontsize": 10,
					"varname": "overview_7_0",
					"presentation": 1,
					"presentation_rect": [
						244,
						136,
						104,
						16
					]
				}
			},
			{
				"box": {
					"id": "obj-48",
					"maxclass": "comment",
					"numinlets": 1,
					"numoutlets": 0,
					"patching_rect": [
						540,
						620,
						220,
						22
					],
					"text": "",
					"fontsize": 10,
					"varname": "overview_8_0",
					"presentation": 1,
					"presentation_rect": [
						244,
						152,
						104,
						16
					]
				}
			},
			{
				"box": {
					"id": "obj-49",
					"maxclass": "comment",
					"numinlets": 1,
					"numoutlets": 0,
					"patching_rect": [
						20,
						660,
						220,
						22
					],
					"text": "State",
					"fontsize": 10,
					"fontface": 1,
					"presentation": 1,
					"presentation_rect": [
						348,
						8,
						108,
						16
					]
				}
			},
			{
				"box": {
					"id": "obj-50",
					"maxclass": "comment",
					"numinlets": 1,
					"numoutlets": 0,
					"patching_rect": [
						280,
						660,
						220,
						22
					],
					"text": "",
					"fontsize": 10,
					"varname": "overview_0_1",
					"presentation": 1,
					"presentation_rect": [
						348,
						24,
						108,
						16
					]
				}
			},
			{
				"box": {
					"id": "obj-51",
					"maxclass": "comment",
					"numinlets": 1,
					"numoutlets": 0,
					"patching_rect": [
						540,
						660,
						220,
						22
					],
					"text": "",
					"fontsize": 10,
					"varname": "overview_1_1",
					"presentation": 1,
					"presentation_rect": [
						348,
						40,
						108,
						16
					]
				}
			},
			{
				"box": {
					"id": "obj-52",
					"maxclass": "comment",
					"numinlets": 1,
					"numoutlets": 0,
					"patching_rect": [
						20,
						700,
						220,
						22
					],
					"text": "",
					"fontsize": 10,
					"varname": "overview_2_1",
					"presentation": 1,
					"presentation_rect": [
						348,
						56,
						108,
						16
					]
				}
			},
			{
				"box": {
					"id": "obj-53",
					"maxclass": "comment",
					"numinlets": 1,
					"numoutlets": 0,
					"patching_rect": [
						280,
						700,
						220,
						22
					],
					"text": "",
					"fontsize": 10,
					"varname": "overview_3_1",
					"presentation": 1,
					"presentation_rect": [
						348,
						72,
						108,
						16
					]
				}
			},
			{
				"box": {
					"id": "obj-54",
					"maxclass": "comment",
					"numinlets": 1,
					"numoutlets": 0,
					"patching_rect": [
						540,
						700,
						220,
						22
					],
					"text": "",
					"fontsize": 10,
					"varname": "overview_4_1",
					"presentation": 1,
					"presentation_rect": [
						348,
						88,
						108,
						16
					]
				}
			},
			{
				"box": {
					"id": "obj-55",
					"maxclass": "comment",
					"numinlets": 1,
					"numoutlets": 0,
					"patching_rect": [
						20,
						740,
						220,
						22
					],
					"text": "",
					"fontsize": 10,
					"varname": "overview_5_1",
					"presentation": 1,
					"presentation_rect": [
						348,
						104,
						108,
						16
					]
				}
			},
			{
				"box": {
					"id": "obj-56",
					"maxclass": "comment",
					"numinlets": 1,
					"numoutlets": 0,
					"patching_rect": [
						280,
						740,
						220,
						22
					],
					"text": "",
					"fontsize": 10,
					"varname": "overview_6_1",
					"presentation": 1,
					"presentation_rect": [
						348,
						120,
						108,
						16
					]
				}
			},
			{
				"box": {
					"id": "obj-57",
					"maxclass": "comment",
					"numinlets": 1,
					"numoutlets": 0,
					"patching_rect": [
						540,
						740,
						220,
						22
					],
					"text": "",
					"fontsize": 10,
					"varname": "overview_7_1",
					"presentation": 1,
					"presentation_rect": [
						348,
						136,
						108,
						16
					]
				}
			},
			{
				"box": {
					"id": "obj-58",
					"maxclass": "comment",
					"numinlets": 1,
					"numoutlets": 0,
					"patching_rect": [
						20,
						780,
						220,
						22
					],
					"text": "",
					"fontsize": 10,
					"varname": "overview_8_1",
					"presentation": 1,
					"presentation_rect": [
						348,
						152,
						108,
						16
					]
				}
			},
			{
				"box": {
					"id": "obj-59",
					"maxclass": "comment",
					"numinlets": 1,
					"numoutlets": 0,
					"patching_rect": [
						280,
						780,
						220,
						22
					],
					"text": "Record",
					"fontsize": 10,
					"fontface": 1,
					"presentation": 1,
					"presentation_rect": [
						456,
						8,
						92,
						16
					]
				}
			},
			{
				"box": {
					"id": "obj-60",
					"maxclass": "comment",
					"numinlets": 1,
					"numoutlets": 0,
					"patching_rect": [
						540,
						780,
						220,
						22
					],
					"text": "",
					"fontsize": 10,
					"varname": "overview_0_2",
					"presentation": 1,
					"presentation_rect": [
						456,
						24,
						92,
						16
					]
				}
			},
			{
				"box": {
					"id": "obj-61",
					"maxclass": "comment",
					"numinlets": 1,
					"numoutlets": 0,
					"patching_rect": [
						20,
						820,
						220,
						22
					],
					"text": "",
					"fontsize": 10,
					"varname": "overview_1_2",
					"presentation": 1,
					"presentation_rect": [
						456,
						40,
						92,
						16
					]
				}
			},
			{
				"box": {
					"id": "obj-62",
					"maxclass": "comment",
					"numinlets": 1,
					"numoutlets": 0,
					"patching_rect": [
						280,
						820,
						220,
						22
					],
					"text": "",
					"fontsize": 10,
					"varname": "overview_2_2",
					"presentation": 1,
					"presentation_rect": [
						456,
						56,
						92,
						16
					]
				}
			},
			{
				"box": {
					"id": "obj-63",
					"maxclass": "comment",
					"numinlets": 1,
					"numoutlets": 0,
					"patching_rect": [
						540,
						820,
						220,
						22
					],
					"text": "",
					"fontsize": 10,
					"varname": "overview_3_2",
					"presentation": 1,
					"presentation_rect": [
						456,
						72,
						92,
						16
					]
				}
			},
			{
				"box": {
					"id": "obj-64",
					"maxclass": "comment",
					"numinlets": 1,
					"numoutlets": 0,
					"patching_rect": [
						20,
						860,
						220,
						22
					],
					"text": "",
					"fontsize": 10,
					"varname": "overview_4_2",
					"presentation": 1,
					"presentation_rect": [
						456,
						88,
						92,
						16
					]
				}
			},
			{
				"box": {
					"id": "obj-65",
					"maxclass": "comment",
					"numinlets": 1,
					"numoutlets": 0,
					"patching_rect": [
						280,
						860,
						220,
						22
					],
					"text": "",
					"fontsize": 10,
					"varname": "overview_5_2",
					"presentation": 1,
					"presentation_rect": [
						456,
						104,
						92,
						16
					]
				}
			},
			{
				"box": {
					"id": "obj-66",
					"maxclass": "comment",
					"numinlets": 1,
					"numoutlets": 0,
					"patching_rect": [
						540,
						860,
						220,
						22
					],
					"text": "",
					"fontsize": 10,
					"varname": "overview_6_2",
					"presentation": 1,
					"presentation_rect": [
						456,
						120,
						92,
						16
					]
				}
			},
			{
				"box": {
					"id": "obj-67",
					"maxclass": "comment",
					"numinlets": 1,
					"numoutlets": 0,
					"patching_rect": [
						20,
						900,
						220,
						22
					],
					"text": "",
					"fontsize": 10,
					"varname": "overview_7_2",
					"presentation": 1,
					"presentation_rect": [
						456,
						136,
						92,
						16
					]
				}
			},
			{
				"box": {
					"id": "obj-68",
					"maxclass": "comment",
					"numinlets": 1,
					"numoutlets": 0,
					"patching_rect": [
						280,
						900,
						220,
						22
					],
					"text": "",
					"fontsize": 10,
					"varname": "overview_8_2",
					"presentation": 1,
					"presentation_rect": [
						456,
						152,
						92,
						16
					]
				}
			},
			{
				"box": {
					"id": "obj-69",
					"maxclass": "comment",
					"numinlets": 1,
					"numoutlets": 0,
					"patching_rect": [
						540,
						900,
						220,
						22
					],
					"text": "Playback",
					"fontsize": 10,
					"fontface": 1,
					"presentation": 1,
					"presentation_rect": [
						548,
						8,
						76,
						16
					]
				}
			},
			{
				"box": {
					"id": "obj-70",
					"maxclass": "comment",
					"numinlets": 1,
					"numoutlets": 0,
					"patching_rect": [
						20,
						940,
						220,
						22
					],
					"text": "",
					"fontsize": 10,
					"varname": "overview_0_3",
					"presentation": 1,
					"presentation_rect": [
						548,
						24,
						76,
						16
					]
				}
			},
			{
				"box": {
					"id": "obj-71",
					"maxclass": "comment",
					"numinlets": 1,
					"numoutlets": 0,
					"patching_rect": [
						280,
						940,
						220,
						22
					],
					"text": "",
					"fontsize": 10,
					"varname": "overview_1_3",
					"presentation": 1,
					"presentation_rect": [
						548,
						40,
						76,
						16
					]
				}
			},
			{
				"box": {
					"id": "obj-72",
					"maxclass": "comment",
					"numinlets": 1,
					"numoutlets": 0,
					"patching_rect": [
						540,
						940,
						220,
						22
					],
					"text": "",
					"fontsize": 10,
					"varname": "overview_2_3",
					"presentation": 1,
					"presentation_rect": [
						548,
						56,
						76,
						16
					]
				}
			},
			{
				"box": {
					"id": "obj-73",
					"maxclass": "comment",
					"numinlets": 1,
					"numoutlets": 0,
					"patching_rect": [
						20,
						980,
						220,
						22
					],
					"text": "",
					"fontsize": 10,
					"varname": "overview_3_3",
					"presentation": 1,
					"presentation_rect": [
						548,
						72,
						76,
						16
					]
				}
			},
			{
				"box": {
					"id": "obj-74",
					"maxclass": "comment",
					"numinlets": 1,
					"numoutlets": 0,
					"patching_rect": [
						280,
						980,
						220,
						22
					],
					"text": "",
					"fontsize": 10,
					"varname": "overview_4_3",
					"presentation": 1,
					"presentation_rect": [
						548,
						88,
						76,
						16
					]
				}
			},
			{
				"box": {
					"id": "obj-75",
					"maxclass": "comment",
					"numinlets": 1,
					"numoutlets": 0,
					"patching_rect": [
						540,
						980,
						220,
						22
					],
					"text": "",
					"fontsize": 10,
					"varname": "overview_5_3",
					"presentation": 1,
					"presentation_rect": [
						548,
						104,
						76,
						16
					]
				}
			},
			{
				"box": {
					"id": "obj-76",
					"maxclass": "comment",
					"numinlets": 1,
					"numoutlets": 0,
					"patching_rect": [
						20,
						1020,
						220,
						22
					],
					"text": "",
					"fontsize": 10,
					"varname": "overview_6_3",
					"presentation": 1,
					"presentation_rect": [
						548,
						120,
						76,
						16
					]
				}
			},
			{
				"box": {
					"id": "obj-77",
					"maxclass": "comment",
					"numinlets": 1,
					"numoutlets": 0,
					"patching_rect": [
						280,
						1020,
						220,
						22
					],
					"text": "",
					"fontsize": 10,
					"varname": "overview_7_3",
					"presentation": 1,
					"presentation_rect": [
						548,
						136,
						76,
						16
					]
				}
			},
			{
				"box": {
					"id": "obj-78",
					"maxclass": "comment",
					"numinlets": 1,
					"numoutlets": 0,
					"patching_rect": [
						540,
						1020,
						220,
						22
					],
					"text": "",
					"fontsize": 10,
					"varname": "overview_8_3",
					"presentation": 1,
					"presentation_rect": [
						548,
						152,
						76,
						16
					]
				}
			}
		],
		"lines": [
			{
				"patchline": {
					"source": [
						"obj-1",
						0
					],
					"destination": [
						"obj-2",
						0
					]
				}
			},
			{
				"patchline": {
					"source": [
						"obj-1",
						1
					],
					"destination": [
						"obj-2",
						1
					]
				}
			},
			{
				"patchline": {
					"source": [
						"obj-4",
						0
					],
					"destination": [
						"obj-3",
						0
					]
				}
			},
			{
				"patchline": {
					"source": [
						"obj-3",
						0
					],
					"destination": [
						"obj-5",
						0
					]
				}
			},
			{
				"patchline": {
					"source": [
						"obj-6",
						0
					],
					"destination": [
						"obj-7",
						0
					]
				}
			},
			{
				"patchline": {
					"source": [
						"obj-7",
						1
					],
					"destination": [
						"obj-8",
						0
					]
				}
			},
			{
				"patchline": {
					"source": [
						"obj-8",
						0
					],
					"destination": [
						"obj-3",
						0
					]
				}
			},
			{
				"patchline": {
					"source": [
						"obj-7",
						0
					],
					"destination": [
						"obj-9",
						0
					]
				}
			},
			{
				"patchline": {
					"source": [
						"obj-9",
						0
					],
					"destination": [
						"obj-10",
						0
					]
				}
			},
			{
				"patchline": {
					"source": [
						"obj-10",
						0
					],
					"destination": [
						"obj-11",
						0
					]
				}
			},
			{
				"patchline": {
					"source": [
						"obj-11",
						0
					],
					"destination": [
						"obj-3",
						0
					]
				}
			},
			{
				"patchline": {
					"source": [
						"obj-3",
						1
					],
					"destination": [
						"obj-12",
						0
					]
				}
			},
			{
				"patchline": {
					"source": [
						"obj-15",
						0
					],
					"destination": [
						"obj-17",
						0
					]
				}
			},
			{
				"patchline": {
					"source": [
						"obj-17",
						0
					],
					"destination": [
						"obj-16",
						0
					]
				}
			},
			{
				"patchline": {
					"source": [
						"obj-17",
						1
					],
					"destination": [
						"obj-18",
						0
					]
				}
			},
			{
				"patchline": {
					"source": [
						"obj-18",
						1
					],
					"destination": [
						"obj-16",
						0
					]
				}
			},
			{
				"patchline": {
					"source": [
						"obj-16",
						0
					],
					"destination": [
						"obj-3",
						0
					]
				}
			},
			{
				"patchline": {
					"source": [
						"obj-16",
						0
					],
					"destination": [
						"obj-19",
						0
					]
				}
			},
			{
				"patchline": {
					"source": [
						"obj-19",
						0
					],
					"destination": [
						"obj-20",
						0
					]
				}
			},
			{
				"patchline": {
					"source": [
						"obj-19",
						1
					],
					"destination": [
						"obj-21",
						0
					]
				}
			},
			{
				"patchline": {
					"source": [
						"obj-20",
						0
					],
					"destination": [
						"obj-22",
						0
					]
				}
			},
			{
				"patchline": {
					"source": [
						"obj-21",
						0
					],
					"destination": [
						"obj-14",
						0
					]
				}
			},
			{
				"patchline": {
					"source": [
						"obj-22",
						0
					],
					"destination": [
						"obj-14",
						0
					]
				}
			},
			{
				"patchline": {
					"source": [
						"obj-25",
						0
					],
					"destination": [
						"obj-27",
						0
					]
				}
			},
			{
				"patchline": {
					"source": [
						"obj-27",
						0
					],
					"destination": [
						"obj-26",
						0
					]
				}
			},
			{
				"patchline": {
					"source": [
						"obj-27",
						1
					],
					"destination": [
						"obj-28",
						0
					]
				}
			},
			{
				"patchline": {
					"source": [
						"obj-28",
						1
					],
					"destination": [
						"obj-26",
						0
					]
				}
			},
			{
				"patchline": {
					"source": [
						"obj-26",
						0
					],
					"destination": [
						"obj-3",
						0
					]
				}
			},
			{
				"patchline": {
					"source": [
						"obj-26",
						0
					],
					"destination": [
						"obj-29",
						0
					]
				}
			},
			{
				"patchline": {
					"source": [
						"obj-29",
						0
					],
					"destination": [
						"obj-30",
						0
					]
				}
			},
			{
				"patchline": {
					"source": [
						"obj-29",
						1
					],
					"destination": [
						"obj-31",
						0
					]
				}
			},
			{
				"patchline": {
					"source": [
						"obj-30",
						0
					],
					"destination": [
						"obj-32",
						0
					]
				}
			},
			{
				"patchline": {
					"source": [
						"obj-31",
						0
					],
					"destination": [
						"obj-24",
						0
					]
				}
			},
			{
				"patchline": {
					"source": [
						"obj-32",
						0
					],
					"destination": [
						"obj-24",
						0
					]
				}
			},
			{
				"patchline": {
					"source": [
						"obj-33",
						0
					],
					"destination": [
						"obj-34",
						0
					]
				}
			},
			{
				"patchline": {
					"source": [
						"obj-34",
						0
					],
					"destination": [
						"obj-3",
						0
					]
				}
			},
			{
				"patchline": {
					"source": [
						"obj-37",
						0
					],
					"destination": [
						"obj-38",
						0
					]
				}
			},
			{
				"patchline": {
					"source": [
						"obj-38",
						0
					],
					"destination": [
						"obj-3",
						0
					]
				}
			}
		]
	}
}
