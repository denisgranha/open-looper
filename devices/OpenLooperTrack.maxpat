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
		"devicewidth": 316,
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
					"text": "v8 ol_track.js",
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
					"text": "receive ol_to_tracks",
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
					"text": "send ol_to_master",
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
					"maxclass": "message",
					"numinlets": 2,
					"numoutlets": 1,
					"patching_rect": [
						20,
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
					"text": "Waiting for master...",
					"outlettype": [
						""
					],
					"presentation": 1,
					"presentation_rect": [
						8,
						8,
						220,
						22
					]
				}
			},
			{
				"box": {
					"id": "obj-9",
					"maxclass": "live.comment",
					"numinlets": 1,
					"numoutlets": 0,
					"patching_rect": [
						540,
						100,
						220,
						22
					],
					"text": "REC",
					"presentation": 1,
					"presentation_rect": [
						8,
						38,
						50,
						18
					]
				}
			},
			{
				"box": {
					"id": "obj-10",
					"maxclass": "panel",
					"numinlets": 1,
					"numoutlets": 0,
					"patching_rect": [
						20,
						140,
						220,
						22
					],
					"shape": 1,
					"rounded": 0,
					"border": 0,
					"shadow": 0,
					"ignoreclick": 1,
					"bgfillcolor": [
						0.94,
						0.27,
						0.24,
						1
					],
					"bgfillcolor_type": "color",
					"bgfillcolor_color": [
						0.94,
						0.27,
						0.24,
						1
					],
					"presentation": 1,
					"presentation_rect": [
						20,
						68,
						16,
						16
					]
				}
			},
			{
				"box": {
					"id": "obj-11",
					"maxclass": "live.text",
					"numinlets": 1,
					"numoutlets": 2,
					"patching_rect": [
						280,
						140,
						220,
						22
					],
					"varname": "rec",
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
							"parameter_longname": "Record",
							"parameter_shortname": "Record",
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
						56,
						40,
						40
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
					"text": "rec",
					"outlettype": [
						""
					]
				}
			},
			{
				"box": {
					"id": "obj-13",
					"maxclass": "newobj",
					"numinlets": 2,
					"numoutlets": 2,
					"patching_rect": [
						20,
						180,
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
					"id": "obj-14",
					"maxclass": "newobj",
					"numinlets": 2,
					"numoutlets": 2,
					"patching_rect": [
						280,
						180,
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
					"id": "obj-15",
					"maxclass": "newobj",
					"numinlets": 1,
					"numoutlets": 2,
					"patching_rect": [
						540,
						180,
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
					"id": "obj-16",
					"maxclass": "newobj",
					"numinlets": 2,
					"numoutlets": 1,
					"patching_rect": [
						20,
						220,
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
					"id": "obj-17",
					"maxclass": "message",
					"numinlets": 2,
					"numoutlets": 1,
					"patching_rect": [
						280,
						220,
						220,
						22
					],
					"text": "bgfillcolor 0.973 0.672 0.658 1",
					"outlettype": [
						""
					]
				}
			},
			{
				"box": {
					"id": "obj-18",
					"maxclass": "message",
					"numinlets": 2,
					"numoutlets": 1,
					"patching_rect": [
						540,
						220,
						220,
						22
					],
					"text": "bgfillcolor 0.94 0.27 0.24 1",
					"outlettype": [
						""
					]
				}
			},
			{
				"box": {
					"id": "obj-19",
					"maxclass": "live.comment",
					"numinlets": 1,
					"numoutlets": 0,
					"patching_rect": [
						20,
						260,
						220,
						22
					],
					"text": "PLAY/STOP",
					"presentation": 1,
					"presentation_rect": [
						64,
						38,
						60,
						18
					]
				}
			},
			{
				"box": {
					"id": "obj-20",
					"maxclass": "panel",
					"numinlets": 1,
					"numoutlets": 0,
					"patching_rect": [
						280,
						260,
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
					"varname": "playStopIconPlay",
					"horizontal_direction": 0,
					"vertical_direction": 1,
					"presentation": 1,
					"presentation_rect": [
						76,
						68,
						16,
						16
					]
				}
			},
			{
				"box": {
					"id": "obj-21",
					"maxclass": "panel",
					"numinlets": 1,
					"numoutlets": 0,
					"patching_rect": [
						540,
						260,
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
					"varname": "playStopIconStop",
					"hidden": 1,
					"presentation": 1,
					"presentation_rect": [
						77,
						69,
						14,
						14
					]
				}
			},
			{
				"box": {
					"id": "obj-22",
					"maxclass": "live.text",
					"numinlets": 1,
					"numoutlets": 2,
					"patching_rect": [
						20,
						300,
						220,
						22
					],
					"varname": "playstop",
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
							"parameter_longname": "Play Stop",
							"parameter_shortname": "Play Stop",
							"parameter_type": 2,
							"parameter_enum": [
								"off",
								"on"
							]
						}
					},
					"presentation": 1,
					"presentation_rect": [
						64,
						56,
						40,
						40
					]
				}
			},
			{
				"box": {
					"id": "obj-23",
					"maxclass": "message",
					"numinlets": 2,
					"numoutlets": 1,
					"patching_rect": [
						280,
						300,
						220,
						22
					],
					"text": "playstop",
					"outlettype": [
						""
					]
				}
			},
			{
				"box": {
					"id": "obj-24",
					"maxclass": "newobj",
					"numinlets": 2,
					"numoutlets": 2,
					"patching_rect": [
						540,
						300,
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
					"id": "obj-25",
					"maxclass": "newobj",
					"numinlets": 2,
					"numoutlets": 2,
					"patching_rect": [
						20,
						340,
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
					"id": "obj-26",
					"maxclass": "newobj",
					"numinlets": 1,
					"numoutlets": 2,
					"patching_rect": [
						280,
						340,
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
					"id": "obj-27",
					"maxclass": "newobj",
					"numinlets": 2,
					"numoutlets": 1,
					"patching_rect": [
						540,
						340,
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
					"id": "obj-28",
					"maxclass": "message",
					"numinlets": 2,
					"numoutlets": 1,
					"patching_rect": [
						20,
						380,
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
					"id": "obj-29",
					"maxclass": "message",
					"numinlets": 2,
					"numoutlets": 1,
					"patching_rect": [
						280,
						380,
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
					"id": "obj-30",
					"maxclass": "message",
					"numinlets": 2,
					"numoutlets": 1,
					"patching_rect": [
						540,
						380,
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
					"text": "bgfillcolor 0.85 0.85 0.85 1",
					"outlettype": [
						""
					]
				}
			},
			{
				"box": {
					"id": "obj-32",
					"maxclass": "live.toggle",
					"numinlets": 1,
					"numoutlets": 1,
					"patching_rect": [
						280,
						420,
						220,
						22
					],
					"varname": "recordMode",
					"outlettype": [
						""
					],
					"parameter_enable": 1,
					"saved_attribute_attributes": {
						"valueof": {
							"parameter_longname": "Free Record",
							"parameter_shortname": "Free Record",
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
					"id": "obj-33",
					"maxclass": "newobj",
					"numinlets": 1,
					"numoutlets": 1,
					"patching_rect": [
						540,
						420,
						220,
						22
					],
					"text": "prepend setting recordMode",
					"outlettype": [
						""
					]
				}
			},
			{
				"box": {
					"id": "obj-34",
					"maxclass": "live.comment",
					"numinlets": 1,
					"numoutlets": 0,
					"patching_rect": [
						20,
						460,
						220,
						22
					],
					"text": "Rec until REC again",
					"presentation": 1,
					"presentation_rect": [
						28,
						103,
						150,
						18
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
					"text": "Start",
					"varname": "startModeLabel",
					"presentation": 1,
					"presentation_rect": [
						8,
						126,
						60,
						18
					]
				}
			},
			{
				"box": {
					"id": "obj-36",
					"maxclass": "live.menu",
					"numinlets": 1,
					"numoutlets": 3,
					"patching_rect": [
						540,
						460,
						220,
						22
					],
					"varname": "startMode",
					"outlettype": [
						"",
						"",
						"float"
					],
					"parameter_enable": 1,
					"saved_attribute_attributes": {
						"valueof": {
							"parameter_longname": "Start Mode",
							"parameter_shortname": "Start Mode",
							"parameter_type": 2,
							"parameter_enum": [
								"Manual",
								"At bar"
							],
							"parameter_initial_enable": 1,
							"parameter_initial": [
								0
							]
						}
					},
					"presentation": 1,
					"presentation_rect": [
						8,
						144,
						60,
						18
					]
				}
			},
			{
				"box": {
					"id": "obj-37",
					"maxclass": "newobj",
					"numinlets": 1,
					"numoutlets": 1,
					"patching_rect": [
						20,
						500,
						220,
						22
					],
					"text": "prepend setting startMode",
					"outlettype": [
						""
					]
				}
			},
			{
				"box": {
					"id": "obj-38",
					"maxclass": "live.comment",
					"numinlets": 1,
					"numoutlets": 0,
					"patching_rect": [
						280,
						500,
						220,
						22
					],
					"text": "Bar",
					"varname": "startBarLabel",
					"presentation": 1,
					"presentation_rect": [
						72,
						126,
						40,
						18
					]
				}
			},
			{
				"box": {
					"id": "obj-39",
					"maxclass": "live.numbox",
					"numinlets": 1,
					"numoutlets": 2,
					"patching_rect": [
						540,
						500,
						220,
						22
					],
					"varname": "startBar",
					"outlettype": [
						"",
						"float"
					],
					"parameter_enable": 1,
					"saved_attribute_attributes": {
						"valueof": {
							"parameter_longname": "Start Bar",
							"parameter_shortname": "Start Bar",
							"parameter_type": 1,
							"parameter_mmin": 1,
							"parameter_mmax": 999,
							"parameter_initial_enable": 1,
							"parameter_initial": [
								1
							]
						}
					},
					"presentation": 1,
					"presentation_rect": [
						72,
						144,
						40,
						18
					]
				}
			},
			{
				"box": {
					"id": "obj-40",
					"maxclass": "newobj",
					"numinlets": 1,
					"numoutlets": 1,
					"patching_rect": [
						20,
						540,
						220,
						22
					],
					"text": "prepend setting startBar",
					"outlettype": [
						""
					]
				}
			},
			{
				"box": {
					"id": "obj-41",
					"maxclass": "live.comment",
					"numinlets": 1,
					"numoutlets": 0,
					"patching_rect": [
						280,
						540,
						220,
						22
					],
					"text": "Length",
					"varname": "lengthBarsLabel",
					"presentation": 1,
					"presentation_rect": [
						116,
						126,
						50,
						18
					]
				}
			},
			{
				"box": {
					"id": "obj-42",
					"maxclass": "live.numbox",
					"numinlets": 1,
					"numoutlets": 2,
					"patching_rect": [
						540,
						540,
						220,
						22
					],
					"varname": "lengthBars",
					"outlettype": [
						"",
						"float"
					],
					"parameter_enable": 1,
					"saved_attribute_attributes": {
						"valueof": {
							"parameter_longname": "Length Bars",
							"parameter_shortname": "Length Bars",
							"parameter_type": 1,
							"parameter_mmin": 1,
							"parameter_mmax": 64,
							"parameter_initial_enable": 1,
							"parameter_initial": [
								4
							]
						}
					},
					"presentation": 1,
					"presentation_rect": [
						116,
						144,
						40,
						18
					]
				}
			},
			{
				"box": {
					"id": "obj-43",
					"maxclass": "newobj",
					"numinlets": 1,
					"numoutlets": 1,
					"patching_rect": [
						20,
						580,
						220,
						22
					],
					"text": "prepend setting lengthBars",
					"outlettype": [
						""
					]
				}
			},
			{
				"box": {
					"id": "obj-44",
					"maxclass": "live.comment",
					"numinlets": 1,
					"numoutlets": 0,
					"patching_rect": [
						280,
						580,
						220,
						22
					],
					"text": "Playback",
					"presentation": 1,
					"presentation_rect": [
						236,
						38,
						70,
						18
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
					"varname": "playbackSummary",
					"hidden": 1,
					"presentation": 1,
					"presentation_rect": [
						236,
						56,
						76,
						18
					]
				}
			},
			{
				"box": {
					"id": "obj-46",
					"maxclass": "live.menu",
					"numinlets": 1,
					"numoutlets": 3,
					"patching_rect": [
						20,
						620,
						220,
						22
					],
					"varname": "playbackMode",
					"outlettype": [
						"",
						"",
						"float"
					],
					"parameter_enable": 1,
					"saved_attribute_attributes": {
						"valueof": {
							"parameter_longname": "Playback Mode",
							"parameter_shortname": "Playback Mode",
							"parameter_type": 2,
							"parameter_enum": [
								"Loop",
								"Bars",
								"Until bar"
							],
							"parameter_initial_enable": 1,
							"parameter_initial": [
								0
							]
						}
					},
					"presentation": 1,
					"presentation_rect": [
						236,
						56,
						70,
						18
					]
				}
			},
			{
				"box": {
					"id": "obj-47",
					"maxclass": "newobj",
					"numinlets": 1,
					"numoutlets": 1,
					"patching_rect": [
						280,
						620,
						220,
						22
					],
					"text": "prepend setting playbackMode",
					"outlettype": [
						""
					]
				}
			},
			{
				"box": {
					"id": "obj-48",
					"maxclass": "live.comment",
					"numinlets": 1,
					"numoutlets": 0,
					"patching_rect": [
						540,
						620,
						220,
						22
					],
					"text": "Bars",
					"varname": "playbackBarsLabel",
					"presentation": 1,
					"presentation_rect": [
						236,
						78,
						40,
						18
					]
				}
			},
			{
				"box": {
					"id": "obj-49",
					"maxclass": "live.numbox",
					"numinlets": 1,
					"numoutlets": 2,
					"patching_rect": [
						20,
						660,
						220,
						22
					],
					"varname": "playbackBars",
					"outlettype": [
						"",
						"float"
					],
					"parameter_enable": 1,
					"saved_attribute_attributes": {
						"valueof": {
							"parameter_longname": "Playback Bars",
							"parameter_shortname": "Playback Bars",
							"parameter_type": 1,
							"parameter_mmin": 1,
							"parameter_mmax": 999,
							"parameter_initial_enable": 1,
							"parameter_initial": [
								8
							]
						}
					},
					"presentation": 1,
					"presentation_rect": [
						236,
						96,
						40,
						18
					]
				}
			},
			{
				"box": {
					"id": "obj-50",
					"maxclass": "newobj",
					"numinlets": 1,
					"numoutlets": 1,
					"patching_rect": [
						280,
						660,
						220,
						22
					],
					"text": "prepend setting playbackBars",
					"outlettype": [
						""
					]
				}
			},
			{
				"box": {
					"id": "obj-51",
					"maxclass": "live.comment",
					"numinlets": 1,
					"numoutlets": 0,
					"patching_rect": [
						540,
						660,
						220,
						22
					],
					"text": "Until bar",
					"varname": "playbackUntilBarLabel",
					"presentation": 1,
					"presentation_rect": [
						236,
						78,
						60,
						18
					]
				}
			},
			{
				"box": {
					"id": "obj-52",
					"maxclass": "live.numbox",
					"numinlets": 1,
					"numoutlets": 2,
					"patching_rect": [
						20,
						700,
						220,
						22
					],
					"varname": "playbackUntilBar",
					"outlettype": [
						"",
						"float"
					],
					"parameter_enable": 1,
					"saved_attribute_attributes": {
						"valueof": {
							"parameter_longname": "Until Bar",
							"parameter_shortname": "Until Bar",
							"parameter_type": 1,
							"parameter_mmin": 1,
							"parameter_mmax": 999,
							"parameter_initial_enable": 1,
							"parameter_initial": [
								17
							]
						}
					},
					"presentation": 1,
					"presentation_rect": [
						236,
						96,
						40,
						18
					]
				}
			},
			{
				"box": {
					"id": "obj-53",
					"maxclass": "newobj",
					"numinlets": 1,
					"numoutlets": 1,
					"patching_rect": [
						280,
						700,
						220,
						22
					],
					"text": "prepend setting playbackUntilBar",
					"outlettype": [
						""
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
						"obj-8",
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
						"obj-13",
						0
					]
				}
			},
			{
				"patchline": {
					"source": [
						"obj-13",
						0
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
						"obj-13",
						1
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
						"obj-14",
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
						"obj-12",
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
						"obj-12",
						0
					],
					"destination": [
						"obj-15",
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
						"obj-16",
						0
					]
				}
			},
			{
				"patchline": {
					"source": [
						"obj-15",
						1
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
						"obj-16",
						0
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
						"obj-17",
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
						"obj-18",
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
						"obj-22",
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
						"obj-24",
						0
					],
					"destination": [
						"obj-23",
						0
					]
				}
			},
			{
				"patchline": {
					"source": [
						"obj-24",
						1
					],
					"destination": [
						"obj-25",
						0
					]
				}
			},
			{
				"patchline": {
					"source": [
						"obj-25",
						1
					],
					"destination": [
						"obj-23",
						0
					]
				}
			},
			{
				"patchline": {
					"source": [
						"obj-23",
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
						"obj-23",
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
						"obj-26",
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
						"obj-26",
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
						"obj-27",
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
						"obj-28",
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
						"obj-29",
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
						"obj-26",
						1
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
						"obj-27",
						0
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
						"obj-21",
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
						"obj-21",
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
						"obj-33",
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
						"obj-3",
						0
					]
				}
			},
			{
				"patchline": {
					"source": [
						"obj-36",
						0
					],
					"destination": [
						"obj-37",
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
						"obj-3",
						0
					]
				}
			},
			{
				"patchline": {
					"source": [
						"obj-39",
						0
					],
					"destination": [
						"obj-40",
						0
					]
				}
			},
			{
				"patchline": {
					"source": [
						"obj-40",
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
						"obj-42",
						0
					],
					"destination": [
						"obj-43",
						0
					]
				}
			},
			{
				"patchline": {
					"source": [
						"obj-43",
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
						"obj-46",
						0
					],
					"destination": [
						"obj-47",
						0
					]
				}
			},
			{
				"patchline": {
					"source": [
						"obj-47",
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
						"obj-49",
						0
					],
					"destination": [
						"obj-50",
						0
					]
				}
			},
			{
				"patchline": {
					"source": [
						"obj-50",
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
						"obj-52",
						0
					],
					"destination": [
						"obj-53",
						0
					]
				}
			},
			{
				"patchline": {
					"source": [
						"obj-53",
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
