#!/bin/bash
# Mare Liberum · what a fresh server is told when it is made (Hetzner: "Cloud config"). It waits for the branch, fetches it and runs its bootstrap.
mkdir -p /etc/mare-tiefe /srv/tiefe/boot
printf 'BRANCH=nexus/tiefe\nGIT=https://mareliberum.dev/dock/mare-liberum.git\n' > /etc/mare-tiefe/setup
export DEBIAN_FRONTEND=noninteractive
until apt-get -o DPkg::Lock::Timeout=600 update -qq && apt-get -o DPkg::Lock::Timeout=600 install -y -qq git ca-certificates curl; do sleep 10; done
until git clone -q --depth 1 -b nexus/tiefe https://mareliberum.dev/dock/mare-liberum.git /srv/tiefe/first; do rm -rf /srv/tiefe/first; sleep 20; done
bash /srv/tiefe/first/deploy/tiefe/bootstrap.sh >> /srv/tiefe/boot/bootstrap.log 2>&1
