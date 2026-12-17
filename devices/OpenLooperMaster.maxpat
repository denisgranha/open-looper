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
		"devicewidth": 416,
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
					"numoutlets": 3,
					"patching_rect": [
						540,
						20,
						220,
						22
					],
					"text": "v8 ol_master.js",
					"outlettype": [
						"",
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
					"numoutlets": 0,
					"patching_rect": [
						540,
						60,
						220,
						22
					],
					"text": "send ---ol_overview",
					"outlettype": []
				}
			},
			{
				"box": {
					"id": "obj-7",
					"maxclass": "newobj",
					"numinlets": 1,
					"numoutlets": 3,
					"patching_rect": [
						20,
						100,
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
					"id": "obj-8",
					"maxclass": "newobj",
					"numinlets": 1,
					"numoutlets": 2,
					"patching_rect": [
						280,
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
					"text": "init",
					"outlettype": [
						""
					]
				}
			},
			{
				"box": {
					"id": "obj-10",
					"maxclass": "message",
					"numinlets": 2,
					"numoutlets": 1,
					"patching_rect": [
						20,
						140,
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
					"id": "obj-11",
					"maxclass": "newobj",
					"numinlets": 2,
					"numoutlets": 1,
					"patching_rect": [
						280,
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
					"text": "tick",
					"outlettype": [
						""
					]
				}
			},
			{
				"box": {
					"id": "obj-13",
					"maxclass": "message",
					"numinlets": 2,
					"numoutlets": 1,
					"patching_rect": [
						20,
						180,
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
						400,
						22
					]
				}
			},
			{
				"box": {
					"id": "obj-14",
					"maxclass": "live.comment",
					"numinlets": 1,
					"numoutlets": 0,
					"patching_rect": [
						280,
						180,
						220,
						22
					],
					"text": "PLAY ALL",
					"presentation": 1,
					"presentation_rect": [
						8,
						38,
						60,
						18
					]
				}
			},
			{
				"box": {
					"id": "obj-15",
					"maxclass": "live.button",
					"numinlets": 1,
					"numoutlets": 1,
					"patching_rect": [
						540,
						180,
						220,
						22
					],
					"varname": "playall",
					"outlettype": [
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
						56,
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
					"maxclass": "live.comment",
					"numinlets": 1,
					"numoutlets": 0,
					"patching_rect": [
						280,
						220,
						220,
						22
					],
					"text": "STOP ALL",
					"presentation": 1,
					"presentation_rect": [
						68,
						38,
						60,
						18
					]
				}
			},
			{
				"box": {
					"id": "obj-18",
					"maxclass": "live.button",
					"numinlets": 1,
					"numoutlets": 1,
					"patching_rect": [
						540,
						220,
						220,
						22
					],
					"varname": "stopall",
					"outlettype": [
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
						56,
						40,
						40
					]
				}
			},
			{
				"box": {
					"id": "obj-19",
					"maxclass": "message",
					"numinlets": 2,
					"numoutlets": 1,
					"patching_rect": [
						20,
						260,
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
					"id": "obj-20",
					"maxclass": "live.comment",
					"numinlets": 1,
					"numoutlets": 0,
					"patching_rect": [
						280,
						260,
						220,
						22
					],
					"text": "RESTART",
					"presentation": 1,
					"presentation_rect": [
						128,
						38,
						60,
						18
					]
				}
			},
			{
				"box": {
					"id": "obj-21",
					"maxclass": "live.button",
					"numinlets": 1,
					"numoutlets": 1,
					"patching_rect": [
						540,
						260,
						220,
						22
					],
					"varname": "restart",
					"outlettype": [
						""
					],
					"parameter_enable": 1,
					"saved_attribute_attributes": {
						"valueof": {
							"parameter_longname": "Restart Plan",
							"parameter_shortname": "Restart Plan",
							"parameter_type": 2,
							"parameter_enum": [
								"off",
								"on"
							]
						}
					},
					"presentation": 1,
					"presentation_rect": [
						128,
						56,
						40,
						40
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
					"text": "restart",
					"outlettype": [
						""
					]
				}
			},
			{
				"box": {
					"id": "obj-23",
					"maxclass": "newobj",
					"numinlets": 1,
					"numoutlets": 1,
					"patching_rect": [
						280,
						300,
						220,
						22
					],
					"text": "pcontrol",
					"outlettype": [
						""
					]
				}
			},
			{
				"box": {
					"id": "obj-24",
					"maxclass": "newobj",
					"numinlets": 1,
					"numoutlets": 0,
					"patching_rect": [
						540,
						300,
						220,
						22
					],
					"text": "p tracks",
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
							120,
							120,
							560,
							300
						],
						"openinpresentation": 1,
						"boxes": [
							{
								"box": {
									"id": "obj-1",
									"maxclass": "jit.cellblock",
									"numinlets": 1,
									"numoutlets": 4,
									"patching_rect": [
										20,
										20,
										220,
										22
									],
									"outlettype": [
										"",
										"",
										"",
										""
									],
									"presentation": 1,
									"presentation_rect": [
										0,
										0,
										560,
										300
									]
								}
							},
							{
								"box": {
									"id": "obj-2",
									"maxclass": "newobj",
									"numinlets": 0,
									"numoutlets": 1,
									"patching_rect": [
										280,
										20,
										220,
										22
									],
									"text": "receive ---ol_overview",
									"outlettype": [
										""
									]
								}
							},
							{
								"box": {
									"id": "obj-3",
									"maxclass": "newobj",
									"numinlets": 0,
									"numoutlets": 1,
									"patching_rect": [
										540,
										20,
										220,
										22
									],
									"text": "inlet",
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
										"obj-2",
										0
									],
									"destination": [
										"obj-1",
										0
									]
								}
							}
						]
					}
				}
			},
			{
				"box": {
					"id": "obj-25",
					"maxclass": "live.comment",
					"numinlets": 1,
					"numoutlets": 0,
					"patching_rect": [
						20,
						340,
						220,
						22
					],
					"text": "TRACKS",
					"presentation": 1,
					"presentation_rect": [
						188,
						38,
						60,
						18
					]
				}
			},
			{
				"box": {
					"id": "obj-26",
					"maxclass": "live.button",
					"numinlets": 1,
					"numoutlets": 1,
					"patching_rect": [
						280,
						340,
						220,
						22
					],
					"varname": "showtracks",
					"outlettype": [
						""
					],
					"parameter_enable": 1,
					"saved_attribute_attributes": {
						"valueof": {
							"parameter_longname": "Show Tracks",
							"parameter_shortname": "Show Tracks",
							"parameter_type": 2,
							"parameter_enum": [
								"off",
								"on"
							]
						}
					},
					"presentation": 1,
					"presentation_rect": [
						188,
						56,
						40,
						40
					]
				}
			},
			{
				"box": {
					"id": "obj-27",
					"maxclass": "message",
					"numinlets": 2,
					"numoutlets": 1,
					"patching_rect": [
						540,
						340,
						220,
						22
					],
					"text": "open",
					"outlettype": [
						""
					]
				}
			},
			{
				"box": {
					"id": "obj-28",
					"maxclass": "live.comment",
					"numinlets": 1,
					"numoutlets": 0,
					"patching_rect": [
						20,
						380,
						220,
						22
					],
					"text": "Disarm after rec",
					"presentation": 1,
					"presentation_rect": [
						264,
						38,
						100,
						18
					]
				}
			},
			{
				"box": {
					"id": "obj-29",
					"maxclass": "live.toggle",
					"numinlets": 1,
					"numoutlets": 1,
					"patching_rect": [
						280,
						380,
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
						264,
						56,
						18,
						18
					]
				}
			},
			{
				"box": {
					"id": "obj-30",
					"maxclass": "newobj",
					"numinlets": 1,
					"numoutlets": 1,
					"patching_rect": [
						540,
						380,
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
					"id": "obj-31",
					"maxclass": "live.comment",
					"numinlets": 1,
					"numoutlets": 0,
					"patching_rect": [
						20,
						420,
						220,
						22
					],
					"text": "MIDI rec quantize",
					"presentation": 1,
					"presentation_rect": [
						8,
						110,
						110,
						18
					]
				}
			},
			{
				"box": {
					"id": "obj-32",
					"maxclass": "live.menu",
					"numinlets": 1,
					"numoutlets": 3,
					"patching_rect": [
						280,
						420,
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
						8,
						128,
						110,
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
					"text": "prepend midiquant",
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
						"obj-3",
						2
					],
					"destination": [
						"obj-6",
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
						"obj-8",
						0
					]
				}
			},
			{
				"patchline": {
					"source": [
						"obj-8",
						1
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
						"obj-3",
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
						"obj-3",
						1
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
						"obj-18",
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
						"obj-3",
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
						"obj-22",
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
						"obj-24",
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
						"obj-27",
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
						"obj-30",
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
			}
		]
	}
}
