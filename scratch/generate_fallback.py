import os
import csv
import json

def parse_csv_to_list(filepath):
    if not os.path.exists(filepath):
        print(f"File not found: {filepath}")
        return []
    with open(filepath, mode='r', encoding='utf-8') as f:
        reader = csv.DictReader(f)
        return [row for row in reader]

def main():
    base_dir = r"C:\Users\Pujo Lestariono\.gemini\antigravity-ide\scratch\english-master"
    data_dir = os.path.join(base_dir, "data")
    
    fallback_data = {
        "beginnerRaw": parse_csv_to_list(os.path.join(data_dir, "vocabulary_beginner.csv")),
        "englishRaw": parse_csv_to_list(os.path.join(data_dir, "vocabulary_english.csv")),
        "toeflRaw": parse_csv_to_list(os.path.join(data_dir, "vocabulary_toefl.csv")),
        "idiomRaw": parse_csv_to_list(os.path.join(data_dir, "idiom.csv")),
        "slangRaw": parse_csv_to_list(os.path.join(data_dir, "slang.csv"))
    }
    
    output_path = os.path.join(data_dir, "data_fallback.js")
    with open(output_path, mode='w', encoding='utf-8') as f:
        f.write("/* Auto-generated fallback for file:// protocol support */\n")
        f.write("window.FALLBACK_DATA = ")
        json.dump(fallback_data, f, ensure_ascii=False)
        f.write(";\n")
        
    print(f"Successfully generated fallback file at {output_path}")

if __name__ == "__main__":
    main()
