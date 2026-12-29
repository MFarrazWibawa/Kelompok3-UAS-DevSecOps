package main

import rego.v1

good := [
  {"Cmd": "from", "Value": ["node:20-alpine"]},
  {"Cmd": "user", "Value": ["appuser"]},
  {"Cmd": "healthcheck", "Value": ["CMD true"]},
]

test_good_dockerfile_passes if {
  count(deny) == 0 with input as good
}

test_missing_user_and_healthcheck if {
  count(deny) == 2 with input as [{"Cmd": "from", "Value": ["node:20-alpine"]}]
}

test_root_and_latest if {
  count(deny) == 2 with input as array.concat(good, [
    {"Cmd": "user", "Value": ["root"]},
    {"Cmd": "from", "Value": ["node:latest"]},
  ])
}
