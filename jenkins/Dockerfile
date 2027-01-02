FROM jenkins/jenkins:lts-jdk17

USER root

RUN apt-get update && apt-get install -y --no-install-recommends \
      curl \
      ca-certificates \
      git \
      python3 \
      python3-pip \
      docker.io \
    && pip3 install --no-cache-dir --break-system-packages ansible checkov \
    && rm -rf /var/lib/apt/lists/*