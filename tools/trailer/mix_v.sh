# Joins the upright shots: the hook first, the V as the sign-off.
set -e
O="meadow net pens harvest bog cave volcano hands race elder rodeo title v"; rm -f listv.txt; for n in $O; do echo "file 'outv/$n.mp4'" >> listv.txt; done
ffmpeg -y -v error -f concat -safe 0 -i listv.txt -c copy silentv.mp4
T(){ s=0; for n in "$@"; do s=$(echo "$s + $(ffprobe -v error -show_entries stream=nb_frames -of csv=p=0 outv/$n.mp4)/30" | bc -l); done; echo $s; }
B=$(T meadow net pens); E=$(T $O); V=$(echo "$E-$(T v)" | bc -l); M=$1
L2=$(echo "$V-$B+0.4" | bc -l); F2=$(echo "$L2-0.7" | bc -l); FO=$(echo "$B-0.2" | bc -l); MB=$(echo "$B*1000/1" | bc); MV=$(echo "$V*1000/1" | bc)
ffmpeg -y -v error -f s16le -ar 44100 -ac 1 -i sting.raw -ss 11 -t $B -i $M/meadow.mp3 -ss 63.2 -t $L2 -i $M/harvester.mp3 -filter_complex "[0:a]aformat=channel_layouts=stereo,volume=1.8,adelay=$MV|$MV[s];[1:a]aformat=sample_rates=44100:channel_layouts=stereo,afade=t=in:d=0.1,afade=t=out:st=$FO:d=0.2,volume=1.5[a];[2:a]aformat=sample_rates=44100:channel_layouts=stereo,afade=t=out:st=$F2:d=0.7,adelay=$MB|$MB[b];[s][a][b]amix=inputs=3:normalize=0,loudnorm=I=-14:TP=-1.5:LRA=11,aresample=44100[o]" -map '[o]' -t $E audiov.wav
ffmpeg -y -v error -i silentv.mp4 -i audiov.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 192k -movflags +faststart -shortest Rainbow-Rancher-short.mp4
