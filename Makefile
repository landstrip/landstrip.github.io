# SPDX-License-Identifier: Apache-2.0
# Copyright (C) Jarkko Sakkinen 2026

GH ?= gh
ASSETS ?= $(CURDIR)/.git/releases/$(VERSION)
export GH VERSION ASSETS

.PHONY: publish-check publish
publish-check publish:
	node publish.js $@
