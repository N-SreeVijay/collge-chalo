# import os
# from groq import Groq

# client = Groq(api_key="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")

# def generate_college_content(context, query):
#     if not context.strip():
#         return {
#             "overview": "",
#             "courses": "",
#             "placements": ""
#         }

#     prompt = f"""
# Using ONLY the information below, generate college details
# in the following format EXACTLY.

# ### University Overview
# <text>

# ### Courses Offered
# <text>

# ### Placements Overview
# <text>

# Rules:
# - Third-person
# - No promotional language
# - No extra sections
# - No markdown other than the headings
# - Do not add new facts

# Context:
# {context}
# """

#     response = client.chat.completions.create(
#         model="llama-3.1-8b-instant",
#         messages=[{"role": "user", "content": prompt}],
#         temperature=0.2,
#     )

#     text = response.choices[0].message.content

#     # -------- SAFE PARSING --------
#     def extract(section):
#         try:
#             return text.split(f"### {section}")[1].split("###")[0].strip()
#         except:
#             return ""

#     return {
#         "overview": extract("University Overview"),
#         "courses": extract("Courses Offered"),
#         "placements": extract("Placements Overview"),
#     }
