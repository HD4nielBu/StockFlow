# StockFlow backend · imagen para la nube (Render / Railway)
# Etapa 1: compila el .jar con Maven y Java 21 (los tests se saltan: usan Testcontainers/Docker).
FROM maven:3.9-eclipse-temurin-21 AS build
WORKDIR /app
COPY pom.xml .
COPY src ./src
RUN mvn -B -q -DskipTests package && cp target/*.jar app.jar

# Etapa 2: solo el Java para ejecutar (imagen más liviana)
FROM eclipse-temurin:21-jre
WORKDIR /app
COPY --from=build /app/app.jar app.jar
# Render gratis da 512 MB: que Java use como máximo el 75 %
ENV JAVA_TOOL_OPTIONS="-XX:MaxRAMPercentage=75 -XX:+UseSerialGC"
EXPOSE 8080
# La base (DB_URL, DB_USERNAME, DB_PASSWORD) llega por variables de entorno que se pegan en Render.
# Render indica el puerto en PORT; si no existe, 8080. application.yml NO cambia: el modo local sigue igual.
ENTRYPOINT ["sh", "-c", "exec java -Dserver.port=${PORT:-8080} -jar app.jar"]
