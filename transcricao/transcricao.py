from groq import Groq

client = Groq(api_key="YOUR_GROQ_API_KEY")

with open("audio.mp3", "rb") as arquivo:
    transcricao = client.audio.transcriptions.create(
        model="whisper-large-v3",
        file=arquivo,
        language="pt",
        response_format="text"
    )

with open("transcricao.txt", "w", encoding="utf-8") as f:
    f.write(transcricao)

print("Pronto! Veja o arquivo transcricao.txt")
print(transcricao)
