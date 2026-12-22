FROM eclipse-temurin:21-jdk AS build

WORKDIR /app

COPY Code ./Code

RUN mkdir -p out && javac -d out Code/backend/*.java

FROM eclipse-temurin:21-jre

WORKDIR /app

COPY --from=build /app/out ./out

EXPOSE 8080

CMD ["java", "-cp", "out", "Code.backend.Main"]