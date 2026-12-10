# Joins the shots and adds the sting and the music.
set -e
O="v meadow net pens harvest bog cave volcano hands race elder rodeo title"; rm -f list.txt; for n in $O; do echo "file 'out/$n.mp4'" >> list.txt; done
ffmpeg -y -v error -f concat -safe 0 -i list.txt -c copy silent.mp4
T(){ s=0; for n in "$@"; do s=$(echo "$s + $(ffprobe -v error -show_entries stream=nb_frames -of csv=p=0 out/$n.mp4)/30" | bc -l); done; echo $s; }
A=$(T v); B=$(T v meadow net pens); E=$(T $O); M=$1
L1=$(echo "$B-$A" | bc -l); L2=$(echo "$E-$B" | bc -l); F2=$(echo "$L2-1.6" | bc -l); FO=$(echo "$L1-0.25" | bc -l); MA=$(echo "$A*1000/1" | bc); MB=$(echo "$B*1000/1" | bc)
ffmpeg -y -v error -f s16le -ar 44100 -ac 1 -i sting.raw -ss 0 -t $L1 -i $M/meadow.mp3 -ss 62.4 -t $L2 -i $M/harvester.mp3 -filter_complex "[0:a]aformat=channel_layouts=stereo,volume=1.6[s];[1:a]aformat=sample_rates=44100:channel_layouts=stereo,afade=t=in:d=0.3,afade=t=out:st=$FO:d=0.25,volume=1.5,adelay=$MA|$MA[a];[2:a]aformat=sample_rates=44100:channel_layouts=stereo,afade=t=out:st=$F2:d=1.6,adelay=$MB|$MB[b];[s][a][b]amix=inputs=3:normalize=0,loudnorm=I=-15:TP=-1.5:LRA=11,aresample=44100[o]" -map '[o]' -t $E audio.wav
ffmpeg -y -v error -i silent.mp4 -i audio.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 192k -movflags +faststart -shortest Rainbow-Rancher-trailer.mp4
