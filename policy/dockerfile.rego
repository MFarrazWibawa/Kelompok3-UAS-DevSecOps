package main

import rego.v1

deny contains msg if {
  not has_user
  msg := "Dockerfile harus memakai USER non-root"
}

deny contains msg if {
  some i
  input[i].Cmd == "user"
  input[i].Value[0] in {"root", "0"}
  msg := "USER root tidak boleh dipakai"
}

deny contains msg if {
  not has_healthcheck
  msg := "Dockerfile harus memiliki HEALTHCHECK"
}

deny contains msg if {
  some i
  input[i].Cmd == "from"
  endswith(input[i].Value[0], ":latest")
  msg := "Base image tidak boleh memakai tag latest"
}

has_user if {
  some i
  input[i].Cmd == "user"
}

has_healthcheck if {
  some i
  input[i].Cmd == "healthcheck"
}
